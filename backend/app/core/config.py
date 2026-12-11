"""Konfigurasi aplikasi dari variabel lingkungan / file .env."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str = ""
    supabase_service_role_key: str = ""   # RAHASIA: hanya di server, jangan masuk ke frontend
    supabase_anon_key: str = ""           # dipakai untuk memverifikasi token login staf

    cors_origins: str = "http://localhost:5173"   # pisahkan dengan koma
    serve_frontend: bool = False                  # true = FastAPI menyajikan ../frontend/dist
    trust_proxy: bool = False                     # true jika di belakang reverse proxy (X-Forwarded-For)

    # Akun master default (dibuat otomatis saat startup jika diisi)
    master_admin_email: str = ""
    master_admin_password: str = ""
    master_admin_nama: str = "Administrator Desa"
    master_admin_jabatan: str = "Administrator Sistem"

    # Pembatasan laju endpoint publik (per IP)
    rate_ajukan_max: int = 8
    rate_ajukan_window_sec: int = 3600
    rate_lacak_max: int = 30
    rate_lacak_window_sec: int = 600

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
