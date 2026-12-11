"""Membuat/memastikan akun master admin ada (Auth + profil_staf).

Dipanggil saat startup (idempoten) dan bisa dijalankan manual:
    python scripts/ensure_master_admin.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from supabase import create_client  # noqa: E402

from app.core.config import Settings, get_settings  # noqa: E402


def ensure_master_admin(s: Settings | None = None) -> str | None:
    s = s or get_settings()
    email = (s.master_admin_email or "").strip().lower()
    password = s.master_admin_password or ""
    if not email or not password:
        return None
    if not s.supabase_url or not s.supabase_service_role_key:
        print("[master-admin] SUPABASE_URL/SERVICE_ROLE_KEY belum diisi, lewati.", file=sys.stderr)
        return None
    db = create_client(s.supabase_url, s.supabase_service_role_key)

    # cari user existing by email
    uid = None
    page = 1
    while True:
        listed = db.auth.admin.list_users(page=page, per_page=200)
        users = getattr(listed, "users", None) or (listed if isinstance(listed, list) else [])
        if not users:
            break
        for u in users:
            u_email = (getattr(u, "email", None) or (u.get("email") if isinstance(u, dict) else "") or "").lower()
            if u_email == email:
                uid = getattr(u, "id", None) or (u.get("id") if isinstance(u, dict) else None)
                break
        if uid or len(users) < 200:
            break
        page += 1

    if uid:
        # sinkronkan password & metadata agar env jadi sumber kebenaran
        db.auth.admin.update_user_by_id(uid, {"password": password, "email_confirm": True})
        action = "updated"
    else:
        res = db.auth.admin.create_user({"email": email, "password": password, "email_confirm": True})
        uid = res.user.id
        action = "created"

    profil = {"id": uid, "nama_lengkap": s.master_admin_nama, "jabatan": s.master_admin_jabatan, "peran": "admin"}
    db.table("profil_staf").upsert(profil, on_conflict="id").execute()
    print(f"[master-admin] {action}: {email} (id={uid})")
    return uid


if __name__ == "__main__":
    ensure_master_admin()
