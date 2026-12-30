"""Motor offline de conciliação e geração do CSV oficial Receita Saúde v2.1."""

from __future__ import annotations

import csv
import datetime as dt
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional, Tuple


# ---------------------------------------------------------------------------
# Utilidades de texto, CPF, data e moeda
# ---------------------------------------------------------------------------

def only_digits(raw: str | None) -> str:
    return re.sub(r"\D", "", str(raw or ""))


def is_valid_cpf(raw: str | None) -> bool:
    d = only_digits(raw)
    if len(d) != 11 or d == d[0] * 11:
        return False
    s = sum(int(d[i]) * (10 - i) for i in range(9))
    r = (s * 10) % 11
    if r == 10:
        r = 0
    if r != int(d[9]):
        return False
    s = sum(int(d[i]) * (11 - i) for i in range(10))
    r = (s * 10) % 11
    if r == 10:
        r = 0
    return r == int(d[10])


def format_cpf(raw: str | None) -> str:
    d = only_digits(raw)
    if len(d) != 11:
        return str(raw or "")
    return f"{d[:3]}.{d[3:6]}.{d[6:9]}-{d[9:]}"


def normalize_text(raw: str | None) -> str:
    text = str(raw or "").strip().lower()
    nfkd = unicodedata.normalize("NFKD", text)
    ascii_text = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return re.sub(r"[^a-z0-9\s]", " ", ascii_text).strip()


def parse_money(raw: object) -> float:
    if raw is None:
        return 0.0
    if isinstance(raw, (int, float)):
        return float(raw)
    s = str(raw).strip()
    if not s:
        return 0.0
    # Detecta sinal negativo explícito (ex.: saída no extrato bancário)
    negative = s.startswith("-") or s.startswith("(") or " D" in s.upper()
    m = re.search(r"\d[\d.,]*", s)
    if not m:
        return 0.0
    num = m.group(0)
    last_comma = num.rfind(",")
    last_dot = num.rfind(".")
    if last_comma > -1 and last_dot > -1:
        if last_dot > last_comma:
            num = num.replace(",", "")
        else:
            num = num.replace(".", "").replace(",", ".")
    elif last_comma > -1:
        num = num.replace(",", ".")
    try:
        val = float(num)
    except ValueError:
        return 0.0
    return -val if negative else val


def parse_date(raw: object) -> Optional[dt.date]:
    if raw is None:
        return None
    if isinstance(raw, dt.datetime):
        return raw.date()
    if isinstance(raw, dt.date):
        return raw
    s = str(raw).strip()
    if not s:
        return None
    # OFX: YYYYMMDD ou YYYYMMDDHHMMSS
    m_ofx = re.match(r"^(\d{4})(\d{2})(\d{2})", s)
    if m_ofx:
        try:
            return dt.date(int(m_ofx.group(1)), int(m_ofx.group(2)), int(m_ofx.group(3)))
        except ValueError:
            pass
    # BR: DD/MM/AAAA ou DD-MM-AAAA
    m_br = re.search(r"(\d{1,2})[/-](\d{1,2})[/-](\d{4})", s)
    if m_br:
        try:
            return dt.date(int(m_br.group(3)), int(m_br.group(2)), int(m_br.group(1)))
        except ValueError:
            pass
    # ISO: AAAA-MM-DD
    m_iso = re.search(r"(\d{4})-(\d{2})-(\d{2})", s)
    if m_iso:
        try:
            return dt.date(int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3)))
        except ValueError:
            pass
    return None


def format_date_br(d: dt.date) -> str:
    return d.strftime("%d/%m/%Y")


def format_money_csv(amount: float) -> str:
    """Sem separador de milhar, vírgula decimal: ex. 400,00"""
    return f"{amount:.2f}".replace(".", ",")


def format_money_br(amount: float) -> str:
    return f"R$ {amount:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


# ---------------------------------------------------------------------------
# Modelos de dados
# ---------------------------------------------------------------------------

@dataclass
class PatientRecord:
    name: str
    normalized_name: str
    beneficiary_cpf: str = ""
    payer_cpf: str = ""
    appointments_count: int = 0
    expected_total: float = 0.0
    appointment_dates: List[str] = field(default_factory=list)


@dataclass
class BankEntry:
    id: int
    date: dt.date
    amount: float
    description: str
    payer_cpf_in_desc: str = ""


@dataclass
class ReconciledItem:
    id: int
    include: bool
    status: str  # "OK" | "DIVERGENTE" | "SEM_VINCULO" | "CPF_INVALIDO"
    bank_date: dt.date
    bank_amount: float
    bank_description: str
    patient_name: str = ""
    beneficiary_cpf: str = ""
    payer_cpf: str = ""
    expected_total: float = 0.0
    appointments_count: int = 0
    note: str = ""


# ---------------------------------------------------------------------------
# Leitura de arquivos (.xlsx / .csv / .ofx)
# ---------------------------------------------------------------------------

def _read_rows(file_path: str | Path) -> List[List[object]]:
    path = Path(file_path)
    ext = path.suffix.lower()
    if ext in (".xlsx", ".xlsm"):
        import openpyxl  # import tardio para acelerar inicialização
        wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
        ws = wb.active
        rows = [list(r) for r in ws.iter_rows(values_only=True)]
        wb.close()
        return rows
    # CSV / TXT: detecta encoding e delimitador
    raw = None
    for enc in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            raw = path.read_text(encoding=enc)
            break
        except UnicodeDecodeError:
            continue
    if raw is None:
        return []
    sample = raw[:4096]
    delim = ";" if sample.count(";") >= sample.count(",") else ","
    if sample.count("\t") > max(sample.count(";"), sample.count(",")):
        delim = "\t"
    reader = csv.reader(raw.splitlines(), delimiter=delim)
    return [row for row in reader if any(str(c).strip() for c in row)]


def _find_col(headers: List[str], keywords: List[str]) -> int:
    for idx, h in enumerate(headers):
        for kw in keywords:
            if kw in h:
                return idx
    return -1


def load_patients_spreadsheet(file_path: str | Path) -> List[PatientRecord]:
    rows = _read_rows(file_path)
    if not rows:
        return []

    header_idx = -1
    headers: List[str] = []
    for i in range(min(len(rows), 12)):
        cols = [normalize_text(c) for c in rows[i]]
        score = sum([
            any("nome" in c or "paciente" in c or "cliente" in c for c in cols),
            any("cpf" in c for c in cols),
            any("valor" in c or "preco" in c or "sessao" in c or "honor" in c for c in cols),
            any("data" in c or "pagador" in c or "responsavel" in c for c in cols),
        ])
        if score >= 2:
            header_idx = i
            headers = cols
            break

    if header_idx == -1:
        # fallback posicional: Nome, CPF Benef, CPF Pagador, Valor, Data
        idx_name, idx_ben_cpf, idx_pay_cpf, idx_val, idx_date = 0, 1, 2, 3, 4
        start_row = 0
    else:
        idx_name = _find_col(headers, ["nome", "paciente", "cliente", "beneficiario"])
        idx_pay_cpf = _find_col(headers, ["cpf pagador", "cpf responsavel", "cpf do pagador", "cpf do responsavel", "pagador"])
        idx_ben_cpf = _find_col(headers, ["cpf paciente", "cpf beneficiario", "cpf do paciente", "cpf do beneficiario"])
        if idx_ben_cpf == -1:
            # primeiro CPF que não seja o do pagador
            for ci, h in enumerate(headers):
                if "cpf" in h and ci != idx_pay_cpf:
                    idx_ben_cpf = ci
                    break
        idx_val = _find_col(headers, ["valor", "preco", "honor", "total", "quantia"])
        idx_date = _find_col(headers, ["data", "dia"])
        start_row = header_idx + 1

    grouped: dict[str, PatientRecord] = {}
    for row in rows[start_row:]:
        if not row:
            continue
        name = str(row[idx_name] if 0 <= idx_name < len(row) else "").strip()
        if not name or name.lower().startswith("total"):
            continue
        norm = normalize_text(name)
        if not norm:
            continue

        ben_cpf = only_digits(row[idx_ben_cpf]) if 0 <= idx_ben_cpf < len(row) else ""
        pay_cpf = only_digits(row[idx_pay_cpf]) if 0 <= idx_pay_cpf < len(row) else ""
        val = abs(parse_money(row[idx_val])) if 0 <= idx_val < len(row) else 0.0
        d = parse_date(row[idx_date]) if 0 <= idx_date < len(row) else None

        if norm not in grouped:
            grouped[norm] = PatientRecord(
                name=name,
                normalized_name=norm,
                beneficiary_cpf=ben_cpf,
                payer_cpf=pay_cpf or ben_cpf,
            )
        rec = grouped[norm]
        if not rec.beneficiary_cpf and ben_cpf:
            rec.beneficiary_cpf = ben_cpf
        if (not rec.payer_cpf or rec.payer_cpf == rec.beneficiary_cpf) and pay_cpf:
            rec.payer_cpf = pay_cpf
        rec.appointments_count += 1
        rec.expected_total = round(rec.expected_total + val, 2)
        if d:
            rec.appointment_dates.append(format_date_br(d))

    return list(grouped.values())


def load_bank_statement(file_path: str | Path) -> List[BankEntry]:
    path = Path(file_path)
    ext = path.suffix.lower()
    entries: List[BankEntry] = []

    if ext == ".ofx":
        raw = None
        for enc in ("utf-8", "cp1252", "latin-1"):
            try:
                raw = path.read_text(encoding=enc)
                break
            except UnicodeDecodeError:
                continue
        if not raw:
            return []
        blocks = re.findall(r"<STMTTRN>(.*?)</STMTTRN>", raw, flags=re.IGNORECASE | re.DOTALL)
        if not blocks:
            # OFX SGML sem tag de fechamento
            blocks = raw.split("<STMTTRN>")[1:]
        for blk in blocks:
            m_amt = re.search(r"<TRNAMT>\s*([^\r\n<]+)", blk, re.IGNORECASE)
            m_dt = re.search(r"<DTPOSTED>\s*([^\r\n<]+)", blk, re.IGNORECASE)
            m_memo = re.search(r"<MEMO>\s*([^\r\n<]+)", blk, re.IGNORECASE)
            m_name = re.search(r"<NAME>\s*([^\r\n<]+)", blk, re.IGNORECASE)
            amt = parse_money(m_amt.group(1)) if m_amt else 0.0
            if amt <= 0:
                continue  # só entradas (créditos)
            d = parse_date(m_dt.group(1)) if m_dt else None
            if not d:
                continue
            desc = " ".join(
                part.strip()
                for part in [
                    m_name.group(1) if m_name else "",
                    m_memo.group(1) if m_memo else "",
                ]
                if part and part.strip()
            )
            m_cpf = re.search(r"\b(\d{3}\.?\d{3}\.?\d{3}-?\d{2})\b", desc)
            entries.append(
                BankEntry(
                    id=len(entries) + 1,
                    date=d,
                    amount=round(amt, 2),
                    description=desc,
                    payer_cpf_in_desc=only_digits(m_cpf.group(1)) if m_cpf else "",
                )
            )
        return entries

    # CSV ou XLSX de extrato bancário
    rows = _read_rows(path)
    if not rows:
        return []

    header_idx = -1
    headers: List[str] = []
    for i in range(min(len(rows), 15)):
        cols = [normalize_text(c) for c in rows[i]]
        score = sum([
            any("data" in c for c in cols),
            any("valor" in c or "credito" in c or "montante" in c for c in cols),
            any("desc" in c or "hist" in c or "nome" in c or "pagador" in c or "detalhe" in c for c in cols),
        ])
        if score >= 2:
            header_idx = i
            headers = cols
            break

    if header_idx == -1:
        idx_date, idx_desc, idx_val = 0, 1, 2
        start_row = 0
    else:
        idx_date = _find_col(headers, ["data", "dt"])
        idx_val = _find_col(headers, ["valor", "credito", "entrada", "montante"])
        idx_desc = _find_col(headers, ["desc", "hist", "nome", "pagador", "detalhe", "favorecido"])
        start_row = header_idx + 1

    for row in rows[start_row:]:
        if not row:
            continue
        d = parse_date(row[idx_date]) if 0 <= idx_date < len(row) else None
        val = parse_money(row[idx_val]) if 0 <= idx_val < len(row) else 0.0
        desc = str(row[idx_desc] if 0 <= idx_desc < len(row) else "").strip()
        if not d or val <= 0:
            continue  # só entradas positivas
        m_cpf = re.search(r"\b(\d{3}\.?\d{3}\.?\d{3}-?\d{2})\b", desc)
        entries.append(
            BankEntry(
                id=len(entries) + 1,
                date=d,
                amount=round(val, 2),
                description=desc,
                payer_cpf_in_desc=only_digits(m_cpf.group(1)) if m_cpf else "",
            )
        )
    return entries


# ---------------------------------------------------------------------------
# Conciliação: Extrato x Planilha de Atendimentos
# ---------------------------------------------------------------------------

def _match_patient(entry: BankEntry, patients: List[PatientRecord]) -> Optional[PatientRecord]:
    # 1. Tenta por CPF na descrição do extrato
    if entry.payer_cpf_in_desc:
        for p in patients:
            if entry.payer_cpf_in_desc in (p.beneficiary_cpf, p.payer_cpf):
                return p
    # 2. Tenta por nome normalizado / tokens principais
    norm_desc = normalize_text(entry.description)
    best_patient: Optional[PatientRecord] = None
    best_score = 0.0
    for p in patients:
        if p.normalized_name and p.normalized_name in norm_desc:
            return p
        tokens = [t for t in p.normalized_name.split() if len(t) >= 3]
        if not tokens:
            continue
        hits = sum(1 for t in tokens if t in norm_desc)
        score = hits / len(tokens)
        if score >= 0.6 and hits >= 2 and score > best_score:
            best_score = score
            best_patient = p
    return best_patient


def reconcile(
    patients: List[PatientRecord],
    bank_entries: List[BankEntry],
) -> List[ReconciledItem]:
    items: List[ReconciledItem] = []
    # Soma entradas do extrato agrupadas por paciente para comparar com o total da planilha
    patient_bank_totals: dict[str, float] = {}
    matched_list: List[Tuple[BankEntry, Optional[PatientRecord]]] = []

    for entry in bank_entries:
        p = _match_patient(entry, patients)
        matched_list.append((entry, p))
        if p:
            patient_bank_totals[p.normalized_name] = round(
                patient_bank_totals.get(p.normalized_name, 0.0) + entry.amount, 2
            )

    for entry, p in matched_list:
        if not p:
            items.append(
                ReconciledItem(
                    id=entry.id,
                    include=False,
                    status="SEM_VINCULO",
                    bank_date=entry.date,
                    bank_amount=entry.amount,
                    bank_description=entry.description,
                    note="Entrada não encontrada na planilha",
                )
            )
            continue

        ben_cpf = p.beneficiary_cpf
        pay_cpf = p.payer_cpf or ben_cpf
        cpf_ok = is_valid_cpf(ben_cpf) and is_valid_cpf(pay_cpf)
        total_no_extrato = patient_bank_totals.get(p.normalized_name, entry.amount)
        diff = round(total_no_extrato - p.expected_total, 2)
        value_ok = p.expected_total > 0 and abs(diff) <= 0.01

        if not cpf_ok:
            status = "CPF_INVALIDO"
            include = False
            note = "CPF do paciente/pagador ausente ou inválido"
        elif value_ok:
            status = "OK"
            include = True
            note = (
                f"Bateu ({p.appointments_count} atend. = {format_money_br(p.expected_total)})"
            )
        else:
            status = "DIVERGENTE"
            include = False
            note = (
                f"Planilha: {format_money_br(p.expected_total)} "
                f"({p.appointments_count} atend.) · Dif.: {format_money_br(diff)}"
            )

        items.append(
            ReconciledItem(
                id=entry.id,
                include=include,
                status=status,
                bank_date=entry.date,
                bank_amount=entry.amount,
                bank_description=entry.description,
                patient_name=p.name,
                beneficiary_cpf=ben_cpf,
                payer_cpf=pay_cpf,
                expected_total=p.expected_total,
                appointments_count=p.appointments_count,
                note=note,
            )
        )

    return items


# ---------------------------------------------------------------------------
# Geração oficial do CSV Receita Saúde v2.1 (perguntas 24 e 25)
# ---------------------------------------------------------------------------

def generate_receita_saude_csv(
    items: List[ReconciledItem],
    professional_cpf: str,
    professional_crp: str = "",
) -> Tuple[str, List[str]]:
    errors: List[str] = []
    prof_cpf = only_digits(professional_cpf)
    if not is_valid_cpf(prof_cpf):
        errors.append("CPF do(a) psicólogo(a) inválido ou ausente.")

    selected = [it for it in items if it.include]
    if not selected:
        errors.append("Nenhum lançamento selecionado para exportar.")
        return "", errors

    if len(selected) > 1000:
        errors.append("O Receita Saúde aceita no máximo 1.000 linhas por arquivo.")

    years = {it.bank_date.year for it in selected}
    if len(years) > 1:
        errors.append(
            "Todos os lançamentos do mesmo arquivo devem ser do mesmo ano-calendário."
        )

    crp_clean = professional_crp.strip()[:15]
    lines: List[str] = []

    for it in selected:
        ben = only_digits(it.beneficiary_cpf)
        pay = only_digits(it.payer_cpf) or ben
        if not is_valid_cpf(ben):
            errors.append(f"CPF do paciente inválido: {it.patient_name or it.bank_description}")
            continue
        if not is_valid_cpf(pay):
            errors.append(f"CPF do pagador inválido: {it.patient_name or it.bank_description}")
            continue
        if it.bank_amount <= 0:
            errors.append(f"Valor inválido para {it.patient_name or it.bank_description}")
            continue

        desc = f"Atendimento psicologico - {it.patient_name}".replace(";", " ")[:255]
        row = [
            format_date_br(it.bank_date),  # 1. Data do pagamento (DD/MM/AAAA)
            "R01.001.001",                 # 2. Código do rendimento
            "255",                         # 3. Código da ocupação (Psicólogo)
            format_money_csv(it.bank_amount),  # 4. Valor do pagamento (sem milhar)
            "",                            # 5. Valor da dedução (vazio)
            desc,                          # 6. Descrição (<= 255)
            "PF",                          # 7. Recebido de
            pay,                           # 8. CPF do pagador
            ben,                           # 9. CPF do beneficiário
            "",                            # 10. Ind. CPF não informado
            "",                            # 11. CNPJ
            "",                            # 12. Indicador de IRRF
            "",                            # 13. Valor IRRF
            "S",                           # 14. Indicador de recibo
            prof_cpf,                      # 15. CPF do profissional
            crp_clean,                     # 16. Registro profissional (CRP)
        ]
        lines.append(";".join(row))

    return "\n".join(lines), errors
