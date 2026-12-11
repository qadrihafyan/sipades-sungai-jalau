"""Autentikasi staf: token Supabase Auth diverifikasi ke server Auth, lalu dicocokkan dengan profil_staf."""
import hashlib
import time
from dataclasses import dataclass
from typing import Protocol

import httpx


@dataclass
class AuthUser:
    id: str
    email: str | None = None


class TokenVerifier(Protocol):
    def verify(self, token: str) -> AuthUser | None: ...


class SupabaseTokenVerifier:
    """Memanggil GET {SUPABASE_URL}/auth/v1/user. Berlaku untuk semua algoritma tanda tangan JWT Supabase."""

    def __init__(self, url: str, api_key: str, ttl: int = 30) -> None:
        self.endpoint = url.rstrip("/") + "/auth/v1/user"
        self.api_key = api_key
        self.ttl = ttl
        self._cache: dict[str, tuple[float, AuthUser]] = {}
        self._http = httpx.Client(timeout=8)

    def verify(self, token: str) -> AuthUser | None:
        key = hashlib.sha256(token.encode()).hexdigest()
        hit = self._cache.get(key)
        if hit and hit[0] > time.monotonic():
            return hit[1]
        try:
            r = self._http.get(self.endpoint, headers={"apikey": self.api_key, "Authorization": f"Bearer {token}"})
        except httpx.HTTPError:
            return None
        if r.status_code != 200:
            return None
        body = r.json()
        user = AuthUser(id=body["id"], email=body.get("email"))
        if len(self._cache) > 500:
            self._cache.clear()
        self._cache[key] = (time.monotonic() + self.ttl, user)
        return user
