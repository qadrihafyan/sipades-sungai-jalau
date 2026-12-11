"""Repository in-memory: untuk pengujian otomatis (meniru perilaku fungsi SQL ubah_status_surat)."""
import threading
import uuid
from datetime import datetime, timezone

from app.domain.errors import DuplicateKey, InUse, StatusChanged
from app.domain.rules import sanitize_search


def _now() -> datetime:
    return datetime.now(timezone.utc)


class MemoryRepository:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self.pengaturan = {
            "id": 1, "nama_desa": "Sungai Jalau", "kecamatan": "Kampar Utara", "kabupaten": "Kampar",
            "provinsi": "Riau", "alamat": "Jl. Poros Desa Sungai Jalau", "nama_kades": "H. Ahmad Zulkifli, S.Sos",
            "jam_layanan": "Senin - Jumat, 08.00 - 15.00 WIB", "kode_klasifikasi": "470", "kode_desa": "DS-SJ",
        }
        self.jenis = [
            {"kode": "SKU", "nama": "Surat Keterangan Usaha (SKU)", "aktif": True, "urutan": 1},
            {"kode": "DOMISILI", "nama": "Surat Keterangan Domisili", "aktif": True, "urutan": 2},
        ]
        self.penduduk: dict[str, dict] = {}
        self.surat: dict[str, dict] = {}
        self.log: list[dict] = []
        self.counter: dict[int, int] = {}
        self.staf: dict[str, dict] = {}

    # --- referensi ---
    def get_pengaturan(self): return dict(self.pengaturan)
    def list_jenis_surat(self): return sorted((j for j in self.jenis if j["aktif"]), key=lambda j: j["urutan"])

    def statistik(self):
        return {"penduduk": len(self.penduduk), "permohonan": len(self.surat),
                "selesai": sum(1 for s in self.surat.values() if s["status"] == "Selesai")}

    def get_staf(self, user_id):
        s = self.staf.get(user_id)
        return dict(s) if s and s.get("aktif", True) else None

    # --- penduduk ---
    def get_penduduk(self, nik):
        p = self.penduduk.get(nik)
        return dict(p) if p else None

    def list_penduduk(self, q, dusun, page, per_page):
        q = sanitize_search(q).lower()
        rows = [p for p in self.penduduk.values()
                if (not q or q in p["nik"] or q in p["nama"].lower()) and (not dusun or p["dusun"] == dusun)]
        rows.sort(key=lambda p: p["nama"].lower())
        a = (page - 1) * per_page
        return [dict(r) for r in rows[a:a + per_page]], len(rows)

    def list_dusun(self): return sorted({p["dusun"] for p in self.penduduk.values()})

    def create_penduduk(self, data):
        with self._lock:
            if data["nik"] in self.penduduk:
                raise DuplicateKey("nik")
            self.penduduk[data["nik"]] = dict(data)
            return dict(data)

    def update_penduduk(self, nik, data):
        with self._lock:
            if nik not in self.penduduk:
                return None
            self.penduduk[nik].update(data)
            return dict(self.penduduk[nik])

    def delete_penduduk(self, nik):
        with self._lock:
            if nik not in self.penduduk:
                return False
            if any(s["nik"] == nik for s in self.surat.values()):
                raise InUse(nik)
            del self.penduduk[nik]
            return True

    # --- permohonan ---
    def _join(self, s):
        p = self.penduduk[s["nik"]]
        return {**s, "nama": p["nama"], "dusun": p["dusun"]}

    def create_permohonan(self, data):
        with self._lock:
            if any(s["no_resi"] == data["no_resi"] for s in self.surat.values()):
                raise DuplicateKey("no_resi")
            row = {"id": str(uuid.uuid4()), "no_surat_resmi": None, "status": "Menunggu", "keterangan_admin": None,
                   "tanggal_pengajuan": _now(), "tanggal_selesai": None, "diproses_oleh": None, **data}
            self.surat[row["id"]] = row
            return self._join(row)

    def get_permohonan(self, surat_id):
        s = self.surat.get(surat_id)
        return self._join(s) if s else None

    def list_permohonan(self, status, q, page, per_page):
        q = sanitize_search(q).lower()
        rows = [self._join(s) for s in self.surat.values()]
        rows = [r for r in rows if (not status or r["status"] == status) and
                (not q or q in r["no_resi"].lower() or q in r["nik"] or q in r["nama"].lower())]
        rows.sort(key=lambda r: r["tanggal_pengajuan"], reverse=True)
        a = (page - 1) * per_page
        return rows[a:a + per_page], len(rows)

    def find_permohonan(self, *, no_resi=None, nik=None):
        rows = [self._join(s) for s in self.surat.values()
                if (no_resi and s["no_resi"] == no_resi) or (nik and s["nik"] == nik)]
        return sorted(rows, key=lambda r: r["tanggal_pengajuan"], reverse=True)

    def ringkasan_status(self):
        out = {"Menunggu": 0, "Diproses": 0, "Selesai": 0, "Ditolak": 0}
        for s in self.surat.values():
            out[s["status"]] += 1
        return out

    def riwayat(self, surat_id):
        return [dict(r) for r in self.log if r["surat_id"] == surat_id]

    def ubah_status(self, surat_id, dari, ke, keterangan, staf_id):
        with self._lock:
            s = self.surat.get(surat_id)
            if s is None:
                raise KeyError(surat_id)
            if s["status"] != dari:
                raise StatusChanged(s["status"])
            if ke == "Selesai" and not s["no_surat_resmi"]:
                tahun = _now().year
                self.counter[tahun] = self.counter.get(tahun, 0) + 1
                c = self.pengaturan
                s["no_surat_resmi"] = f'{c["kode_klasifikasi"]}/{self.counter[tahun]:03d}/{c["kode_desa"]}/{tahun}'
            s.update(status=ke, keterangan_admin=keterangan, diproses_oleh=staf_id,
                     tanggal_selesai=_now() if ke == "Selesai" else None)
            self.log.append({"surat_id": surat_id, "dari": dari, "ke": ke, "keterangan": keterangan, "waktu": _now()})
            return self._join(s)
