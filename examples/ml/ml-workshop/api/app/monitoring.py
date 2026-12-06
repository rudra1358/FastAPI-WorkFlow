"""Step 26: tiny in-process metrics (reset when the process restarts).
Real systems export these to Prometheus / Datadog / CloudWatch instead."""
import threading
import time
from dataclasses import dataclass, field


@dataclass
class Metrics:
    started_at: float = field(default_factory=time.time)
    requests: int = 0
    errors_5xx: int = 0
    predictions: int = 0
    approvals: int = 0
    total_latency_ms: float = 0.0
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def record_request(self, status_code: int, latency_ms: float) -> None:
        with self._lock:  # sync endpoints run in several threads at once
            self.requests += 1
            self.total_latency_ms += latency_ms
            if status_code >= 500:
                self.errors_5xx += 1

    def record_prediction(self, approved: bool) -> None:
        with self._lock:
            self.predictions += 1
            self.approvals += int(approved)

    def snapshot(self, training_approval_rate: float) -> dict:
        with self._lock:
            rate = self.approvals / self.predictions if self.predictions else 0.0
            return {
                "uptime_seconds": round(time.time() - self.started_at, 1),
                "requests": self.requests,
                "errors_5xx": self.errors_5xx,
                "avg_latency_ms": round(self.total_latency_ms / self.requests, 2) if self.requests else 0.0,
                "predictions": self.predictions,
                "approval_rate": round(rate, 4),
                "training_approval_rate": training_approval_rate,
            }
