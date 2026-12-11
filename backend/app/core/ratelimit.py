"""Pembatas laju sederhana (jendela geser, in-memory per proses). Untuk multi-instance gunakan Redis."""
import threading
import time
from collections import defaultdict, deque

from app.domain.errors import TooManyRequests


class RateLimiter:
    def __init__(self, max_calls: int, window_sec: int) -> None:
        self.max_calls, self.window = max_calls, window_sec
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        with self._lock:
            dq = self._hits[key]
            while dq and dq[0] <= now - self.window:
                dq.popleft()
            if len(dq) >= self.max_calls:
                wait = int(dq[0] + self.window - now) + 1
                raise TooManyRequests(f"Terlalu banyak permintaan. Coba lagi dalam {wait} detik.")
            dq.append(now)
