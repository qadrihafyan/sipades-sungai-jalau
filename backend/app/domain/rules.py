"""Aturan bisnis murni (tanpa I/O) agar mudah diuji."""
import re
import secrets
from datetime import datetime
from enum import Enum

from .errors import InvalidInput


class Status(str, Enum):
    MENUNGGU = "Menunggu"
    DIPROSES = "Diproses"
    SELESAI = "Selesai"
    DITOLAK = "Ditolak"


# Alur status: pengajuan diverifikasi dulu; "Selesai" bersifat final (nomor surat sudah terbit).
TRANSITIONS: dict[Status, set[Status]] = {
    Status.MENUNGGU: {Status.DIPROSES, Status.DITOLAK},
    Status.DIPROSES: {Status.SELESAI, Status.DITOLAK},
    Status.DITOLAK: {Status.DIPROSES},
    Status.SELESAI: set(),
}

NIK_RE = re.compile(r"^[0-9]{16}$")
RESI_RE = re.compile(r"^RESI-[0-9]{6}-[A-Z0-9]{4}$")
_RESI_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # tanpa huruf/angka yang mirip (I, L, O, 0, 1)


def validate_transition(dari: Status, ke: Status, keterangan: str | None) -> None:
    if ke == dari:
        raise InvalidInput(f"Status sudah {dari.value}.")
    if ke not in TRANSITIONS[dari]:
        raise InvalidInput(f"Status tidak dapat diubah dari {dari.value} ke {ke.value}.")
    if ke == Status.DITOLAK and not (keterangan or "").strip():
        raise InvalidInput("Alasan penolakan wajib diisi pada kolom catatan.")


def generate_resi(now: datetime | None = None) -> str:
    now = now or datetime.now()
    tail = "".join(secrets.choice(_RESI_ALPHABET) for _ in range(4))
    return f"RESI-{now:%y%m%d}-{tail}"


def normalize_phone(raw: str) -> str:
    """Terima 08xx / 628xx / +628xx, kembalikan format 08xx. Ditolak jika bukan nomor seluler Indonesia."""
    digits = re.sub(r"[\s\-().]", "", raw or "")
    if digits.startswith("+62"):
        digits = "0" + digits[3:]
    elif digits.startswith("62"):
        digits = "0" + digits[2:]
    if not re.fullmatch(r"08[0-9]{8,12}", digits):
        raise InvalidInput("Nomor HP tidak valid. Gunakan nomor seluler Indonesia, mis. 081234567890.")
    return digits


def mask_nama(nama: str) -> str:
    """'Budi Santoso' -> 'Budi S.' (privasi pada halaman publik)."""
    parts = nama.split()
    if not parts:
        return ""
    return " ".join([parts[0]] + [p[0].upper() + "." for p in parts[1:]])


def sanitize_search(q: str | None) -> str:
    """Buang karakter yang bermakna khusus pada filter PostgREST dan wildcard LIKE."""
    return re.sub(r"[,()*%\\_]", " ", (q or "")).strip()[:60]
