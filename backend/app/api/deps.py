"""Dependency FastAPI: akses container, autentikasi staf, pembatas laju."""
from dataclasses import dataclass

from fastapi import Depends, Header, Request

from app.core.ratelimit import RateLimiter
from app.core.security import TokenVerifier
from app.domain.errors import Forbidden, Unauthorized
from app.repositories.base import Repository
from app.services.penduduk import PendudukService
from app.services.surat import SuratService


@dataclass
class Container:
    repo: Repository
    verifier: TokenVerifier
    limit_ajukan: RateLimiter
    limit_lacak: RateLimiter
    trust_proxy: bool = False


def container(request: Request) -> Container:
    return request.app.state.container


def client_ip(request: Request, c: Container) -> str:
    if c.trust_proxy:
        fwd = request.headers.get("x-forwarded-for")
        if fwd:
            return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def surat_service(c: Container = Depends(container)) -> SuratService:
    return SuratService(c.repo)


def penduduk_service(c: Container = Depends(container)) -> PendudukService:
    return PendudukService(c.repo)


def current_staf(authorization: str | None = Header(default=None), c: Container = Depends(container)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise Unauthorized("Sesi login tidak ditemukan.")
    user = c.verifier.verify(authorization[7:].strip())
    if not user:
        raise Unauthorized("Sesi login tidak valid atau sudah berakhir.")
    staf = c.repo.get_staf(user.id)
    if not staf:
        raise Forbidden("Akun ini bukan perangkat desa yang aktif.")
    return staf


def limit_ajukan(request: Request, c: Container = Depends(container)) -> None:
    c.limit_ajukan.check(client_ip(request, c))


def limit_lacak(request: Request, c: Container = Depends(container)) -> None:
    c.limit_lacak.check(client_ip(request, c))
