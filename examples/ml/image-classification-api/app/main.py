"""Image classification API - serving code only (training lives in train.py)."""
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, File, HTTPException, Query, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse

from app.config import Settings, get_settings
from app.image_io import ImageValidationError, decode_image
from app.models.base import ImageClassifier
from app.schemas import ClassScore, ModelInfo, PredictionResponse

FRONTEND = Path(__file__).resolve().parent.parent / "frontend" / "index.html"


def load_classifier(settings: Settings) -> ImageClassifier:
    if settings.model_backend == "torch":
        # Imported lazily so the default install never needs PyTorch.
        from app.models.torch_classifier import TorchImageNetClassifier

        return TorchImageNetClassifier()
    from app.models.sklearn_classifier import SklearnDigitsClassifier

    return SklearnDigitsClassifier(settings.model_path)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load the model ONCE at startup, not on every request.
    app.state.classifier = load_classifier(get_settings())
    yield
    app.state.classifier = None


app = FastAPI(title="Image Classification API", version="1.0.0", lifespan=lifespan)


def get_classifier(request: Request) -> ImageClassifier:
    return request.app.state.classifier


ClassifierDep = Annotated[ImageClassifier, Depends(get_classifier)]
SettingsDep = Annotated[Settings, Depends(get_settings)]


@app.get("/", include_in_schema=False)
def frontend() -> FileResponse:
    return FileResponse(FRONTEND)


@app.get("/health")
def health(classifier: ClassifierDep) -> dict[str, str]:
    return {"status": "ok", "backend": classifier.backend}


@app.get("/model-info")
def model_info(classifier: ClassifierDep) -> ModelInfo:
    return ModelInfo(
        backend=classifier.backend,
        model_version=classifier.model_version,
        labels=classifier.labels[:20],  # ImageNet has 1000 labels; keep the response small
        input_description=classifier.input_description,
        metrics=classifier.metrics,
    )


@app.post("/predict")
async def predict(
    file: Annotated[UploadFile, File(description="PNG, JPEG or WebP image")],
    classifier: ClassifierDep,
    settings: SettingsDep,
    top_k: Annotated[int | None, Query(ge=1, le=10)] = None,
) -> PredictionResponse:
    # Read at most max+1 bytes: enough to detect "too large" without reading a 5 GB upload.
    data = await file.read(settings.max_upload_bytes + 1)
    try:
        image = decode_image(
            data,
            content_type=file.content_type,
            allowed_content_types=settings.allowed_content_types,
            max_bytes=settings.max_upload_bytes,
            max_pixels=settings.max_image_pixels,
        )
    except ImageValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from None

    k = min(top_k or settings.default_top_k, len(classifier.labels))
    # Inference is CPU-bound: run it in a worker thread so the event loop stays responsive.
    results = await run_in_threadpool(classifier.predict, image, k)
    return PredictionResponse(
        filename=file.filename,
        backend=classifier.backend,
        model_version=classifier.model_version,
        image_size=image.size,
        top_k=[ClassScore(label=label, score=round(score, 4)) for label, score in results],
    )
