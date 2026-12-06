"""Prometheus metrics. Prometheus scrapes GET /metrics every few seconds and stores the
time series; Grafana (or Prometheus' own UI) draws dashboards and fires alerts from them."""
from prometheus_client import Counter, Gauge, Histogram

PREDICTIONS = Counter(
    "ml_predictions_total", "Predicted instances", ["model", "version", "status"]  # status: ok|error|invalid
)
LATENCY = Histogram(
    "ml_prediction_latency_seconds",
    "Model inference time per request",
    ["model", "version"],
    buckets=(0.001, 0.0025, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5),
)
CACHE_HITS = Counter("ml_prediction_cache_hits_total", "Instances served from Redis", ["model", "version"])
MODELS_LOADED = Gauge("ml_models_loaded", "Model versions currently held in memory")
LIVE_ACCURACY = Gauge("ml_live_accuracy", "Accuracy on predictions that received feedback", ["model", "version"])
