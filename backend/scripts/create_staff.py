"""Membuat akun staf: pengguna di Supabase Auth + baris di profil_staf.

Contoh:
    python scripts/create_staff.py --email rina@sungaijalau.desa.id --nama "Rina Marlina, S.AP" \
        --jabatan "Kaur Pelayanan & Umum"
Password diminta lewat prompt (tidak disimpan di riwayat shell). Gunakan password kuat (min. 10 karakter).
"""
import argparse
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from supabase import create_client  # noqa: E402

from app.core.config import get_settings  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--email", required=True)
    ap.add_argument("--nama", required=True)
    ap.add_argument("--jabatan", required=True)
    ap.add_argument("--peran", choices=["admin", "kades"], default="admin")
    ap.add_argument("--password", help="opsional; jika kosong akan diminta lewat prompt")
    a = ap.parse_args()

    s = get_settings()
    if not s.supabase_url or not s.supabase_service_role_key:
        print("Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di backend/.env terlebih dahulu.", file=sys.stderr)
        return 1
    password = a.password or getpass.getpass("Password: ")
    if len(password) < 10:
        print("Password minimal 10 karakter.", file=sys.stderr)
        return 1

    db = create_client(s.supabase_url, s.supabase_service_role_key)
    res = db.auth.admin.create_user({"email": a.email, "password": password, "email_confirm": True})
    uid = res.user.id
    db.table("profil_staf").insert({"id": uid, "nama_lengkap": a.nama, "jabatan": a.jabatan, "peran": a.peran}).execute()
    print(f"Akun staf dibuat: {a.email} ({a.peran}), id={uid}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
