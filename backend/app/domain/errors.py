"""Kesalahan domain; diterjemahkan ke respons HTTP di app/main.py."""


class DomainError(Exception):
    status_code = 400

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


class NotFound(DomainError):
    status_code = 404


class Conflict(DomainError):
    status_code = 409


class InvalidInput(DomainError):
    status_code = 422


class Unauthorized(DomainError):
    status_code = 401


class Forbidden(DomainError):
    status_code = 403


class TooManyRequests(DomainError):
    status_code = 429


class DuplicateKey(Exception):
    """Dilempar repository saat melanggar unique constraint."""


class InUse(Exception):
    """Dilempar repository saat data masih dirujuk data lain (foreign key)."""


class StatusChanged(Exception):
    """Dilempar repository saat status surat sudah berubah (balapan antar-petugas)."""
