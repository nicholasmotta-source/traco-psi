"""Aplicativo desktop moderno 100% offline usando PyWebview (Edge WebView2) + SQLite."""

from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path
from typing import List

import webview

from core import (
    ReconciledItem,
    format_cpf,
    format_date_br,
    generate_receita_saude_csv,
    load_bank_statement,
    load_patients_spreadsheet,
    only_digits,
    parse_date,
    reconcile,
)
from db import (
    get_analytics,
    init_db,
    load_exports_history,
    load_saved_patients,
    record_exports,
    upsert_patients,
)

CONFIG_DIR = Path(os.environ.get("APPDATA", str(Path.home()))) / "ReceitaSaudeOffline"
CONFIG_FILE = CONFIG_DIR / "config.json"


def resource_path(rel: str) -> Path:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).parent))
    return base / rel


def load_config() -> dict:
    try:
        if CONFIG_FILE.exists():
            data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            return {"name": data.get("name", ""), "cpf": data.get("cpf", ""), "crp": data.get("crp", "")}
    except Exception:
        pass
    return {"name": "", "cpf": "", "crp": ""}


def save_config(cpf: str, crp: str, name: str = "") -> None:
    try:
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        existing = load_config()
        CONFIG_FILE.write_text(
            json.dumps(
                {
                    "name": name if name is not None else existing.get("name", ""),
                    "cpf": cpf,
                    "crp": crp,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
    except Exception:
        pass


class Api:
    def __init__(self) -> None:
        self._window = None
        self.sheet_path = ""
        self.bank_path = ""

    def attach(self, window) -> None:
        self._window = window

    def get_config(self) -> dict:
        return load_config()

    def save_prof(self, cpf: str, crp: str, name: str = "") -> dict:
        save_config(only_digits(cpf), (crp or "").strip(), (name or "").strip())
        return {"ok": True}

    def pick_sheet(self) -> str:
        res = self._window.create_file_dialog(
            webview.OPEN_DIALOG,
            allow_multiple=False,
            file_types=("Planilhas (*.xlsx;*.xlsm;*.csv;*.txt)", "Todos (*.*)"),
        )
        if res:
            self.sheet_path = res[0]
            return Path(self.sheet_path).name
        return ""

    def pick_bank(self) -> str:
        res = self._window.create_file_dialog(
            webview.OPEN_DIALOG,
            allow_multiple=False,
            file_types=("Extratos (*.ofx;*.csv;*.xlsx;*.xlsm;*.txt)", "Todos (*.*)"),
        )
        if res:
            self.bank_path = res[0]
            return Path(self.bank_path).name
        return ""

    def run_reconcile(self) -> dict:
        if not self.sheet_path or not self.bank_path:
            return {"error": "Selecione a planilha de atendimentos e o extrato bancário."}
        try:
            loaded_patients = load_patients_spreadsheet(self.sheet_path)
            saved_map = load_saved_patients()
            for p in loaded_patients:
                if p.normalized_name in saved_map:
                    sv = saved_map[p.normalized_name]
                    if not p.beneficiary_cpf and sv.get("beneficiary_cpf"):
                        p.beneficiary_cpf = sv["beneficiary_cpf"]
                    if not p.payer_cpf and sv.get("payer_cpf"):
                        p.payer_cpf = sv["payer_cpf"]
            upsert_patients(loaded_patients)
            bank_entries = load_bank_statement(self.bank_path)
            reconciled = reconcile(loaded_patients, bank_entries)
            return {
                "patients_count": len(loaded_patients),
                "items": [
                    {
                        "id": it.id,
                        "include": it.include,
                        "status": it.status,
                        "bank_date": it.bank_date.isoformat(),
                        "bank_date_br": format_date_br(it.bank_date),
                        "bank_amount": it.bank_amount,
                        "bank_description": it.bank_description,
                        "patient_name": it.patient_name,
                        "beneficiary_cpf": it.beneficiary_cpf,
                        "payer_cpf": it.payer_cpf,
                        "payer_cpf_fmt": format_cpf(it.payer_cpf) if it.payer_cpf else "",
                        "note": it.note,
                    }
                    for it in reconciled
                ],
            }
        except Exception as exc:
            return {"error": str(exc)}

    def export_csv(self, raw_items: List[dict], cpf: str, crp: str) -> dict:
        if not raw_items:
            return {"error": "Execute a conciliação primeiro."}
        clean_cpf = only_digits(cpf)
        clean_crp = (crp or "").strip()
        save_config(clean_cpf, clean_crp)

        rebuilt: List[ReconciledItem] = []
        for r in raw_items:
            d = parse_date(r.get("bank_date"))
            if not d:
                continue
            rebuilt.append(
                ReconciledItem(
                    id=int(r.get("id", 0)),
                    include=bool(r.get("include")),
                    status=str(r.get("status", "")),
                    bank_date=d,
                    bank_amount=float(r.get("bank_amount", 0)),
                    bank_description=str(r.get("bank_description", "")),
                    patient_name=str(r.get("patient_name", "")),
                    beneficiary_cpf=str(r.get("beneficiary_cpf", "")),
                    payer_cpf=str(r.get("payer_cpf", "")),
                    note=str(r.get("note", "")),
                )
            )

        csv_content, errors = generate_receita_saude_csv(rebuilt, clean_cpf, clean_crp)
        if errors:
            return {"error": " | ".join(errors)}

        out = self._window.create_file_dialog(
            webview.SAVE_DIALOG,
            save_filename="receita-saude-lote.csv",
            file_types=("CSV (*.csv)",),
        )
        if not out:
            return {"cancelled": True}
        out_path = out[0] if isinstance(out, (list, tuple)) else out
        if not str(out_path).lower().endswith(".csv"):
            out_path = f"{out_path}.csv"
        Path(out_path).write_text(csv_content, encoding="utf-8")
        count = record_exports(rebuilt)
        return {"ok": True, "count": count, "path": str(out_path)}

    def get_history(self) -> List[dict]:
        rows = load_exports_history()
        result = []
        for r in rows:
            iso = r["bank_date"]
            d_br = f"{iso[8:10]}/{iso[5:7]}/{iso[0:4]}" if len(iso) >= 10 else iso
            result.append(
                {
                    "date_br": d_br,
                    "patient_name": r["patient_name"],
                    "cpf_fmt": format_cpf(r["payer_cpf"]),
                    "bank_amount": float(r["bank_amount"]),
                    "exported_at": str(r["exported_at"]).replace("T", " "),
                }
            )
        return result

    def get_analytics(self) -> dict:
        return get_analytics()

    def open_guide(self) -> dict:
        pdf_path = resource_path("Guia_Receita_Saude_Traco_Psi.pdf")
        if not pdf_path.exists():
            return {"error": "Guia PDF não encontrado no aplicativo."}
        try:
            if sys.platform == "win32":
                os.startfile(str(pdf_path))
            elif sys.platform == "darwin":
                subprocess.Popen(["open", str(pdf_path)])
            else:
                subprocess.Popen(["xdg-open", str(pdf_path)])
            return {"ok": True}
        except Exception as exc:
            return {"error": str(exc)}


if __name__ == "__main__":
    init_db()
    api = Api()
    html_path = resource_path("ui/index.html")
    window = webview.create_window(
        "Traço Psi · Receita Saúde",
        url=html_path.as_uri(),
        js_api=api,
        width=1240,
        height=800,
        min_size=(1000, 680),
        background_color="#F6F3EC",
    )
    api.attach(window)
    ico = resource_path("traco_psi.ico")
    webview.start(icon=str(ico) if sys.platform == "win32" and ico.exists() else None)
