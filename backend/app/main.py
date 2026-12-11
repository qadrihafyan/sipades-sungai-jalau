"""Aplikasi FastAPI SIPADES Sungai Jalau."""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api import admin, public
from app.api.deps import Container
from app.core.config import Settings, get_settings
from app.core.ratelimit import RateLimiter
from app.domain.errors import DomainError

FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
log = logging.getLogger(__name__)


def build_container(s: Settings) -> Container:
    from app.core.security import SupabaseTokenVerifier
    from app.repositories.supabase_repo import SupabaseRepository

    return Container(
        repo=SupabaseRepository(s.supabase_url, s.supabase_service_role_key),
        verifier=SupabaseTokenVerifier(s.supabase_url, s.supabase_anon_key or s.supabase_service_role_key),
        limit_ajukan=RateLimiter(s.rate_ajukan_max, s.rate_ajukan_window_sec),
        limit_lacak=RateLimiter(s.rate_lacak_max, s.rate_lacak_window_sec),
        trust_proxy=s.trust_proxy,
    )


def create_app(container: Container | None = None, settings: Settings | None = None) -> FastAPI:
    s = settings or get_settings()

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if container is None and s.master_admin_email and s.master_admin_password:
            try:
                from scripts.ensure_master_admin import ensure_master_admin
                ensure_master_admin(s)
            except Exception:
                log.exception("Gagal memastikan akun master admin")
        yield

    app = FastAPI(title="SIPADES Sungai Jalau API", version="2.0.0", lifespan=lifespan)
    app.state.container = container or build_container(s)

    app.add_middleware(CORSMiddleware, allow_origins=s.cors_list, allow_credentials=False,
                       allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["Authorization", "Content-Type"])

    @app.exception_handler(DomainError)
    async def _domain(_: Request, exc: DomainError):
        return JSONResponse({"detail": exc.message}, status_code=exc.status_code)

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError):
        fields = []
        for e in exc.errors():
            loc = [str(p) for p in e["loc"] if p not in ("body", "query", "path")]
            fields.append({"field": ".".join(loc), "message": str(e["msg"]).removeprefix("Value error, ")})
        return JSONResponse({"detail": "Data yang dikirim belum valid.", "fields": fields}, status_code=422)

    @app.get("/api/health", tags=["sistem"])
    def health():
        return {"status": "ok"}

    app.include_router(public.router)
    app.include_router(admin.router)

    if s.serve_frontend and FRONTEND_DIST.exists():
        app.mount("/assets", StaticFiles(directory=FRONTEND_DIST / "assets"), name="assets")

        @app.get("/{path:path}", include_in_schema=False)
        def spa(path: str):
            if path.startswith("api/"):
                return JSONResponse({"detail": "Tidak ditemukan."}, status_code=404)
            f = FRONTEND_DIST / path
            return FileResponse(f if path and f.is_file() else FRONTEND_DIST / "index.html")

    return app


def app_factory() -> FastAPI:  # uvicorn app.main:app_factory --factory
    return create_app()
