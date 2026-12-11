"""Implementasi Repository di atas Supabase (PostgREST via supabase-py, memakai service_role key)."""
from datetime import datetime, timezone

from postgrest.exceptions import APIError
from supabase import Client, create_client

from app.domain.errors import DuplicateKey, InUse, StatusChanged
from app.domain.rules import sanitize_search

STATUSES = ("Menunggu", "Diproses", "Selesai", "Ditolak")


def _rows(resp) -> list[dict]:
    return resp.data or []


def _one(resp) -> dict | None:
    rows = _rows(resp)
    return rows[0] if rows else None


class SupabaseRepository:
    def __init__(self, url: str, service_key: str) -> None:
        if not url or not service_key:
            raise RuntimeError("SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi (lihat .env.example).")
        self.db: Client = create_client(url, service_key)

    # --- referensi ---
    def get_pengaturan(self) -> dict:
        row = _one(self.db.table("pengaturan_desa").select("*").eq("id", 1).limit(1).execute())
        if not row:
            raise RuntimeError("Tabel pengaturan_desa kosong. Jalankan supabase/seed.sql.")
        return row

    def list_jenis_surat(self) -> list[dict]:
        return _rows(self.db.table("jenis_surat").select("kode,nama").eq("aktif", True).order("urutan").execute())

    def _count(self, table: str, **eq) -> int:
        q = self.db.table(table).select("*", count="exact", head=True)
        for k, v in eq.items():
            q = q.eq(k, v)
        return q.execute().count or 0

    def statistik(self) -> dict:
        return {"penduduk": self._count("penduduk"), "permohonan": self._count("permohonan_surat"),
                "selesai": self._count("permohonan_surat", status="Selesai")}

    def get_staf(self, user_id: str) -> dict | None:
        return _one(self.db.table("profil_staf").select("*").eq("id", user_id).eq("aktif", True).limit(1).execute())

    # --- penduduk ---
    def get_penduduk(self, nik: str) -> dict | None:
        return _one(self.db.table("penduduk").select("*").eq("nik", nik).limit(1).execute())

    def list_penduduk(self, q, dusun, page, per_page):
        q = sanitize_search(q)
        query = self.db.table("penduduk").select("*", count="exact")
        if q:
            query = query.or_(f"nik.ilike.%{q}%,nama.ilike.%{q}%")
        if dusun:
            query = query.eq("dusun", dusun)
        a = (page - 1) * per_page
        resp = query.order("nama").range(a, a + per_page - 1).execute()
        return _rows(resp), resp.count or 0

    def list_dusun(self) -> list[str]:
        return sorted({r["dusun"] for r in _rows(self.db.table("penduduk").select("dusun").execute())})

    def create_penduduk(self, data: dict) -> dict:
        try:
            return _rows(self.db.table("penduduk").insert(data).execute())[0]
        except APIError as e:
            if e.code == "23505":
                raise DuplicateKey("nik") from e
            raise

    def update_penduduk(self, nik: str, data: dict) -> dict | None:
        data = {**data, "updated_at": datetime.now(timezone.utc).isoformat()}
        return _one(self.db.table("penduduk").update(data).eq("nik", nik).execute())

    def delete_penduduk(self, nik: str) -> bool:
        try:
            return bool(_rows(self.db.table("penduduk").delete().eq("nik", nik).execute()))
        except APIError as e:
            if e.code == "23503":
                raise InUse(nik) from e
            raise

    # --- permohonan ---
    def create_permohonan(self, data: dict) -> dict:
        try:
            row = _rows(self.db.table("permohonan_surat").insert(data).execute())[0]
        except APIError as e:
            if e.code == "23505":
                raise DuplicateKey("no_resi") from e
            raise
        return self.get_permohonan(row["id"]) or row

    def get_permohonan(self, surat_id: str) -> dict | None:
        return _one(self.db.table("v_permohonan").select("*").eq("id", surat_id).limit(1).execute())

    def list_permohonan(self, status, q, page, per_page):
        q = sanitize_search(q)
        query = self.db.table("v_permohonan").select("*", count="exact")
        if status:
            query = query.eq("status", status)
        if q:
            query = query.or_(f"no_resi.ilike.%{q}%,nik.ilike.%{q}%,nama.ilike.%{q}%")
        a = (page - 1) * per_page
        resp = query.order("tanggal_pengajuan", desc=True).range(a, a + per_page - 1).execute()
        return _rows(resp), resp.count or 0

    def find_permohonan(self, *, no_resi=None, nik=None) -> list[dict]:
        query = self.db.table("v_permohonan").select("*")
        query = query.eq("no_resi", no_resi) if no_resi else query.eq("nik", nik)
        return _rows(query.order("tanggal_pengajuan", desc=True).limit(20).execute())

    def ringkasan_status(self) -> dict[str, int]:
        return {s: self._count("permohonan_surat", status=s) for s in STATUSES}

    def riwayat(self, surat_id: str) -> list[dict]:
        return _rows(self.db.table("riwayat_status").select("dari,ke,keterangan,waktu")
                     .eq("surat_id", surat_id).order("waktu").execute())

    def ubah_status(self, surat_id, dari, ke, keterangan, staf_id) -> dict:
        try:
            self.db.rpc("ubah_status_surat", {"p_id": surat_id, "p_dari": dari, "p_ke": ke,
                                              "p_keterangan": keterangan, "p_staf": staf_id}).execute()
        except APIError as e:
            if "STATUS_BERUBAH" in (e.message or ""):
                raise StatusChanged(dari) from e
            if "SURAT_TIDAK_ADA" in (e.message or ""):
                raise KeyError(surat_id) from e
            raise
        return self.get_permohonan(surat_id)  # type: ignore[return-value]
