"""Persistência local em SQLite para o Traço Psi · Receita Saúde Offline."""

from __future__ import annotations

import datetime as dt
import os
import sqlite3
from pathlib import Path
from typing import Dict, List

from core import PatientRecord, ReconciledItem

DATA_DIR = Path(os.environ.get("APPDATA", str(Path.home()))) / "ReceitaSaudeOffline"
DB_PATH = DATA_DIR / "traco_psi_offline.db"


def _connect() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS patients (
                normalized_name TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                beneficiary_cpf TEXT DEFAULT '',
                payer_cpf TEXT DEFAULT '',
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS exports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                bank_date TEXT NOT NULL,
                month_key TEXT NOT NULL,
                bank_amount REAL NOT NULL,
                patient_name TEXT NOT NULL,
                beneficiary_cpf TEXT NOT NULL,
                payer_cpf TEXT NOT NULL,
                exported_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def upsert_patients(patients: List[PatientRecord]) -> None:
    if not patients:
        return
    init_db()
    now = dt.datetime.now().isoformat(timespec="seconds")
    with _connect() as conn:
        for p in patients:
            conn.execute(
                """
                INSERT INTO patients (normalized_name, name, beneficiary_cpf, payer_cpf, updated_at)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(normalized_name) DO UPDATE SET
                    name = excluded.name,
                    beneficiary_cpf = CASE WHEN excluded.beneficiary_cpf <> '' THEN excluded.beneficiary_cpf ELSE patients.beneficiary_cpf END,
                    payer_cpf = CASE WHEN excluded.payer_cpf <> '' THEN excluded.payer_cpf ELSE patients.payer_cpf END,
                    updated_at = excluded.updated_at
                """,
                (p.normalized_name, p.name, p.beneficiary_cpf, p.payer_cpf, now),
            )
        conn.commit()


def load_saved_patients() -> Dict[str, Dict[str, str]]:
    init_db()
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM patients").fetchall()
    return {
        r["normalized_name"]: {
            "name": r["name"],
            "beneficiary_cpf": r["beneficiary_cpf"],
            "payer_cpf": r["payer_cpf"],
        }
        for r in rows
    }


def record_exports(items: List[ReconciledItem]) -> int:
    selected = [it for it in items if it.include]
    if not selected:
        return 0
    init_db()
    now = dt.datetime.now().isoformat(timespec="seconds")
    with _connect() as conn:
        for it in selected:
            iso = it.bank_date.isoformat()
            conn.execute(
                """
                INSERT INTO exports (bank_date, month_key, bank_amount, patient_name, beneficiary_cpf, payer_cpf, exported_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    iso,
                    iso[:7],
                    it.bank_amount,
                    it.patient_name or it.bank_description,
                    it.beneficiary_cpf,
                    it.payer_cpf or it.beneficiary_cpf,
                    now,
                ),
            )
        conn.commit()
    return len(selected)


def load_exports_history(limit: int = 300) -> List[Dict]:
    init_db()
    with _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM exports ORDER BY bank_date DESC, id DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_analytics() -> Dict:
    init_db()
    with _connect() as conn:
        total_revenue = conn.execute(
            "SELECT COALESCE(SUM(bank_amount), 0) FROM exports"
        ).fetchone()[0]
        total_receipts = conn.execute("SELECT COUNT(*) FROM exports").fetchone()[0]
        total_patients = conn.execute("SELECT COUNT(*) FROM patients").fetchone()[0]
        monthly_rows = conn.execute(
            """
            SELECT month_key, SUM(bank_amount) as total, COUNT(*) as qty
            FROM exports
            GROUP BY month_key
            ORDER BY month_key ASC
            """
        ).fetchall()
    avg_ticket = (total_revenue / total_receipts) if total_receipts > 0 else 0.0
    return {
        "total_revenue": float(total_revenue or 0.0),
        "total_receipts": int(total_receipts or 0),
        "total_patients": int(total_patients or 0),
        "avg_ticket": float(avg_ticket),
        "monthly": [
            {"month": r["month_key"], "total": float(r["total"]), "qty": int(r["qty"])}
            for r in monthly_rows
        ],
    }
