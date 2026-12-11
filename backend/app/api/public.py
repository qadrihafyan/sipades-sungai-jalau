from fastapi import APIRouter, Depends, Query

from app.api.deps import Container, container, limit_ajukan, limit_lacak, surat_service
from app.schemas.models import InfoDesa, PermohonanCreate, PermohonanDibuat, PermohonanPublik, Statistik
from app.services.surat import SuratService

router = APIRouter(prefix="/api/public", tags=["publik"])


@router.get("/info", response_model=InfoDesa)
def info(c: Container = Depends(container)):
    return {**c.repo.get_pengaturan(), "jenis_surat": c.repo.list_jenis_surat()}


@router.get("/statistik", response_model=Statistik)
def statistik(c: Container = Depends(container)):
    return c.repo.statistik()


@router.post("/permohonan", response_model=PermohonanDibuat, status_code=201, dependencies=[Depends(limit_ajukan)])
def ajukan(body: PermohonanCreate, svc: SuratService = Depends(surat_service)):
    return svc.ajukan(nik=body.nik, kode_jenis=body.jenis_surat, no_hp=body.no_hp, keperluan=body.keperluan)


@router.get("/lacak", response_model=list[PermohonanPublik], dependencies=[Depends(limit_lacak)])
def lacak(kode: str = Query(min_length=5, max_length=40), svc: SuratService = Depends(surat_service)):
    return svc.lacak(kode)
