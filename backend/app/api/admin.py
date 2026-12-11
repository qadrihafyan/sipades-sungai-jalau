from fastapi import APIRouter, Depends, Query, Response

from app.api.deps import Container, container, current_staf, penduduk_service, surat_service
from app.domain.rules import Status
from app.schemas.models import (DataCetak, Page, Penduduk, PendudukIn, PendudukUpdate, Permohonan,
                                PermohonanDetail, RingkasanStatus, Staf, StatusUpdate)
from app.services.penduduk import PendudukService
from app.services.surat import SuratService

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(current_staf)])


@router.get("/me", response_model=Staf)
def me(staf: dict = Depends(current_staf)):
    return staf


@router.get("/ringkasan", response_model=RingkasanStatus)
def ringkasan(c: Container = Depends(container)):
    return c.repo.ringkasan_status()


# ---------- permohonan ----------
@router.get("/permohonan", response_model=Page[Permohonan])
def daftar_permohonan(status: Status | None = None, q: str = "", page: int = Query(1, ge=1),
                      per_page: int = Query(15, ge=1, le=100), c: Container = Depends(container)):
    items, total = c.repo.list_permohonan(status.value if status else None, q, page, per_page)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@router.get("/permohonan/{surat_id}", response_model=PermohonanDetail)
def detail_permohonan(surat_id: str, svc: SuratService = Depends(surat_service)):
    return svc.detail(surat_id)


@router.post("/permohonan/{surat_id}/status", response_model=PermohonanDetail)
def ubah_status(surat_id: str, body: StatusUpdate, staf: dict = Depends(current_staf),
                svc: SuratService = Depends(surat_service)):
    return svc.ubah_status(surat_id, body.status, body.keterangan, staf["id"])


@router.get("/permohonan/{surat_id}/cetak", response_model=DataCetak)
def data_cetak(surat_id: str, svc: SuratService = Depends(surat_service)):
    return svc.data_cetak(surat_id)


# ---------- penduduk ----------
@router.get("/penduduk", response_model=Page[Penduduk])
def daftar_penduduk(q: str = "", dusun: str | None = None, page: int = Query(1, ge=1),
                    per_page: int = Query(15, ge=1, le=100), c: Container = Depends(container)):
    items, total = c.repo.list_penduduk(q, dusun, page, per_page)
    return {"items": items, "total": total, "page": page, "per_page": per_page}


@router.get("/dusun", response_model=list[str])
def daftar_dusun(c: Container = Depends(container)):
    return c.repo.list_dusun()


@router.post("/penduduk", response_model=Penduduk, status_code=201)
def tambah_penduduk(body: PendudukIn, svc: PendudukService = Depends(penduduk_service)):
    return svc.tambah(body.model_dump(mode="json"))


@router.put("/penduduk/{nik}", response_model=Penduduk)
def ubah_penduduk(nik: str, body: PendudukUpdate, svc: PendudukService = Depends(penduduk_service)):
    return svc.ubah(nik, body.model_dump(mode="json"))


@router.delete("/penduduk/{nik}", status_code=204)
def hapus_penduduk(nik: str, svc: PendudukService = Depends(penduduk_service)):
    svc.hapus(nik)
    return Response(status_code=204)
