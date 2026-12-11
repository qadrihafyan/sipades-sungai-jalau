from datetime import date, datetime
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, Field, field_validator

from app.domain.rules import NIK_RE, Status

T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    per_page: int


# ---------- Publik ----------
class PermohonanCreate(BaseModel):
    nik: str
    jenis_surat: str = Field(description="kode jenis surat, mis. SKU")
    no_hp: str
    keperluan: str = Field(min_length=10, max_length=500)

    @field_validator("nik")
    @classmethod
    def _nik(cls, v: str) -> str:
        v = v.strip()
        if not NIK_RE.match(v):
            raise ValueError("NIK harus 16 digit angka.")
        return v

    @field_validator("keperluan")
    @classmethod
    def _keperluan(cls, v: str) -> str:
        v = " ".join(v.split())
        if len(v) < 10:
            raise ValueError("Keperluan minimal 10 karakter.")
        return v


class PermohonanDibuat(BaseModel):
    no_resi: str
    nama: str
    jenis_surat: str
    status: Status
    tanggal_pengajuan: datetime


class PermohonanPublik(BaseModel):
    no_resi: str
    nama: str
    jenis_surat: str
    status: Status
    tanggal_pengajuan: datetime
    tanggal_selesai: datetime | None = None
    keterangan_admin: str | None = None


class JenisSurat(BaseModel):
    kode: str
    nama: str


class InfoDesa(BaseModel):
    nama_desa: str
    kecamatan: str
    kabupaten: str
    provinsi: str
    alamat: str
    jam_layanan: str
    jenis_surat: list[JenisSurat]


class Statistik(BaseModel):
    penduduk: int
    permohonan: int
    selesai: int


# ---------- Admin ----------
class Staf(BaseModel):
    id: str
    nama_lengkap: str
    jabatan: str
    peran: Literal["admin", "kades"]


class Permohonan(BaseModel):
    id: str
    no_resi: str
    no_surat_resmi: str | None = None
    nik: str
    nama: str
    dusun: str
    jenis_surat: str
    keperluan: str
    no_hp: str
    status: Status
    keterangan_admin: str | None = None
    tanggal_pengajuan: datetime
    tanggal_selesai: datetime | None = None


class Riwayat(BaseModel):
    dari: Status | None = None
    ke: Status
    keterangan: str | None = None
    waktu: datetime


class PermohonanDetail(Permohonan):
    riwayat: list[Riwayat]
    transisi_berikut: list[Status]


class StatusUpdate(BaseModel):
    status: Status
    keterangan: str | None = Field(default=None, max_length=500)


class RingkasanStatus(BaseModel):
    Menunggu: int = 0
    Diproses: int = 0
    Selesai: int = 0
    Ditolak: int = 0


class PendudukBase(BaseModel):
    no_kk: str
    nama: str = Field(min_length=2, max_length=100)
    tempat_lahir: str = Field(min_length=2, max_length=50)
    tanggal_lahir: date
    jenis_kelamin: Literal["Laki-laki", "Perempuan"]
    agama: str = Field(min_length=3, max_length=20)
    pekerjaan: str = Field(min_length=2, max_length=50)
    dusun: str = Field(min_length=2, max_length=50)
    alamat: str = Field(min_length=5, max_length=300)

    @field_validator("no_kk")
    @classmethod
    def _kk(cls, v: str) -> str:
        v = v.strip()
        if not NIK_RE.match(v):
            raise ValueError("No. KK harus 16 digit angka.")
        return v

    @field_validator("tanggal_lahir")
    @classmethod
    def _not_future(cls, v: date) -> date:
        if v > date.today():
            raise ValueError("Tanggal lahir tidak boleh di masa depan.")
        return v

    @field_validator("nama", "tempat_lahir", "agama", "pekerjaan", "dusun", "alamat")
    @classmethod
    def _strip(cls, v: str) -> str:
        return " ".join(v.split())


class PendudukIn(PendudukBase):
    nik: str

    @field_validator("nik")
    @classmethod
    def _nik(cls, v: str) -> str:
        v = v.strip()
        if not NIK_RE.match(v):
            raise ValueError("NIK harus 16 digit angka.")
        return v


class PendudukUpdate(PendudukBase):
    """Pembaruan: NIK tidak dapat diubah (diambil dari path)."""


class Penduduk(PendudukIn):
    pass


class DataCetak(BaseModel):
    surat: Permohonan
    penduduk: Penduduk
    desa: dict
