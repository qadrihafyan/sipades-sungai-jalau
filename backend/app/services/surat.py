"""Logika layanan permohonan surat (publik dan admin)."""
from app.domain import rules
from app.domain.errors import Conflict, DuplicateKey, InvalidInput, NotFound, StatusChanged
from app.domain.rules import Status
from app.repositories.base import Repository


class SuratService:
    def __init__(self, repo: Repository) -> None:
        self.repo = repo

    # ---------- publik ----------
    def ajukan(self, *, nik: str, kode_jenis: str, no_hp: str, keperluan: str) -> dict:
        warga = self.repo.get_penduduk(nik)
        if not warga:
            # Pesan sengaja tidak membocorkan data lain; warga diarahkan ke kantor desa.
            raise NotFound("NIK tidak terdaftar pada data kependudukan desa. Hubungi kantor desa untuk pendataan.")
        jenis = next((j for j in self.repo.list_jenis_surat() if j["kode"] == kode_jenis), None)
        if not jenis:
            raise InvalidInput("Jenis surat tidak tersedia.")
        phone = rules.normalize_phone(no_hp)

        for _ in range(6):  # tabrakan no. resi sangat jarang; ulangi dengan kode baru
            try:
                row = self.repo.create_permohonan({
                    "no_resi": rules.generate_resi(), "nik": nik, "jenis_surat": jenis["nama"],
                    "no_hp": phone, "keperluan": keperluan,
                })
                return {**row, "nama": rules.mask_nama(warga["nama"])}
            except DuplicateKey:
                continue
        raise Conflict("Gagal membuat nomor resi. Coba kirim ulang.")

    def lacak(self, kode: str) -> list[dict]:
        kode = (kode or "").strip().upper().replace(" ", "")
        if rules.NIK_RE.match(kode):
            rows = self.repo.find_permohonan(nik=kode)
        elif rules.RESI_RE.match(kode):
            rows = self.repo.find_permohonan(no_resi=kode)
        else:
            raise InvalidInput("Masukkan nomor resi (mis. RESI-261203-A7K2) atau NIK 16 digit.")
        return [{**r, "nama": rules.mask_nama(r["nama"])} for r in rows]

    # ---------- admin ----------
    def detail(self, surat_id: str) -> dict:
        row = self.repo.get_permohonan(surat_id)
        if not row:
            raise NotFound("Permohonan tidak ditemukan.")
        return {**row, "riwayat": self.repo.riwayat(surat_id),
                "transisi_berikut": sorted(rules.TRANSITIONS[Status(row["status"])], key=lambda s: s.value)}

    def ubah_status(self, surat_id: str, ke: Status, keterangan: str | None, staf_id: str) -> dict:
        row = self.repo.get_permohonan(surat_id)
        if not row:
            raise NotFound("Permohonan tidak ditemukan.")
        keterangan = (keterangan or "").strip() or None
        dari = Status(row["status"])
        rules.validate_transition(dari, ke, keterangan)
        try:
            self.repo.ubah_status(surat_id, dari.value, ke.value, keterangan, staf_id)
        except StatusChanged:
            raise Conflict("Status permohonan baru saja diubah petugas lain. Muat ulang halaman.")
        except KeyError:
            raise NotFound("Permohonan tidak ditemukan.")
        return self.detail(surat_id)

    def data_cetak(self, surat_id: str) -> dict:
        row = self.repo.get_permohonan(surat_id)
        if not row:
            raise NotFound("Permohonan tidak ditemukan.")
        if row["status"] != Status.SELESAI.value or not row.get("no_surat_resmi"):
            raise Conflict("Surat hanya dapat dicetak setelah berstatus Selesai.")
        warga = self.repo.get_penduduk(row["nik"])
        if not warga:
            raise NotFound("Data penduduk tidak ditemukan.")
        desa = self.repo.get_pengaturan()
        return {"surat": row, "penduduk": warga, "desa": desa}
