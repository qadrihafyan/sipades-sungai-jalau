import sys
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.api.deps import Container  # noqa: E402
from app.core.config import Settings  # noqa: E402
from app.core.ratelimit import RateLimiter  # noqa: E402
from app.core.security import AuthUser  # noqa: E402
from app.main import create_app  # noqa: E402
from app.repositories.memory import MemoryRepository  # noqa: E402

STAF_ID = "staf-1"


class FakeVerifier:
    def verify(self, token):
        return {"token-staf": AuthUser(STAF_ID), "token-warga": AuthUser("warga-1")}.get(token)


def seed(repo: MemoryRepository):
    repo.staf[STAF_ID] = {"id": STAF_ID, "nama_lengkap": "Rina Marlina, S.AP", "jabatan": "Kaur Pelayanan", "peran": "admin", "aktif": True}
    for nik, nama, dusun in [("1401041205900001", "Budi Santoso", "Dusun I"), ("1401045508950002", "Siti Aminah Rahma", "Dusun II")]:
        repo.create_penduduk({"nik": nik, "no_kk": "1401040101150001", "nama": nama, "tempat_lahir": "Kampar",
                              "tanggal_lahir": "1990-05-12", "jenis_kelamin": "Laki-laki", "agama": "Islam",
                              "pekerjaan": "Petani", "dusun": dusun, "alamat": "Jl. Poros Desa RT 01/RW 01"})


@pytest.fixture()
def repo():
    r = MemoryRepository()
    seed(r)
    return r


@pytest.fixture()
def client(repo):
    c = Container(repo=repo, verifier=FakeVerifier(), limit_ajukan=RateLimiter(100, 60), limit_lacak=RateLimiter(100, 60))
    return TestClient(create_app(container=c, settings=Settings(cors_origins="http://localhost:5173")))


@pytest.fixture()
def auth():
    return {"Authorization": "Bearer token-staf"}


@pytest.fixture()
def ajukan(client):
    def _do(nik="1401041205900001", jenis="SKU", hp="0812-7511-2233", keperluan="Pengajuan Kredit Usaha Rakyat"):
        return client.post("/api/public/permohonan", json={"nik": nik, "jenis_surat": jenis, "no_hp": hp, "keperluan": keperluan})
    return _do
