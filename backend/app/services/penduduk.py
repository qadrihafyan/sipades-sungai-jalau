from app.domain.errors import Conflict, NotFound
from app.domain.errors import DuplicateKey, InUse
from app.repositories.base import Repository


class PendudukService:
    def __init__(self, repo: Repository) -> None:
        self.repo = repo

    def tambah(self, data: dict) -> dict:
        try:
            return self.repo.create_penduduk(data)
        except DuplicateKey:
            raise Conflict("NIK sudah terdaftar.")

    def ubah(self, nik: str, data: dict) -> dict:
        row = self.repo.update_penduduk(nik, data)
        if not row:
            raise NotFound("Data penduduk tidak ditemukan.")
        return row

    def hapus(self, nik: str) -> None:
        try:
            if not self.repo.delete_penduduk(nik):
                raise NotFound("Data penduduk tidak ditemukan.")
        except InUse:
            raise Conflict("Penduduk tidak dapat dihapus karena masih memiliki riwayat permohonan surat.")
