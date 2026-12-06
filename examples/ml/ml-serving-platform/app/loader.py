"""Load model artifacts on demand and keep the most recently used ones in memory (LRU).

Loading from disk is slow (and big models use lots of RAM), so we load each version
once, reuse it for every request, and evict the least recently used one when more
than `max_models` are loaded.
"""
import threading
from collections import OrderedDict
from dataclasses import dataclass
from typing import Any

import joblib
from pydantic import BaseModel

from app.dynamic_schema import build_input_model
from app.metrics import MODELS_LOADED
from app.models import ModelVersion
from app.schemas import ModelMetadata


@dataclass
class LoadedModel:
    estimator: Any
    metadata: ModelMetadata
    input_model: type[BaseModel]

    @property
    def feature_names(self) -> list[str]:
        return [f.name for f in self.metadata.features]


class ModelCache:
    def __init__(self, max_models: int):
        self.max_models = max_models
        self._items: OrderedDict[int, LoadedModel] = OrderedDict()
        self._lock = threading.Lock()

    def get(self, mv: ModelVersion) -> LoadedModel:
        with self._lock:
            if mv.id in self._items:
                self._items.move_to_end(mv.id)  # mark as recently used
                return self._items[mv.id]
        # Load outside the lock so one slow load doesn't block requests for other models.
        meta = ModelMetadata.model_validate(mv.metadata_json)
        loaded = LoadedModel(
            estimator=joblib.load(mv.artifact_path),  # only admins can upload: joblib can execute code
            metadata=meta,
            input_model=build_input_model(mv.name, mv.version, meta.features),
        )
        with self._lock:
            self._items[mv.id] = loaded
            while len(self._items) > self.max_models:
                self._items.popitem(last=False)  # evict the least recently used
            MODELS_LOADED.set(len(self._items))
        return loaded

    def loaded_ids(self) -> list[int]:
        with self._lock:
            return list(self._items)
