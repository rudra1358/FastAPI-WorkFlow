"""OPTIONAL production-style backend: a pretrained torchvision CNN (ImageNet, 1000 classes).

NOT used by default and NOT run in the tests (it needs ~200 MB+ of PyTorch and
downloads ~10 MB of weights on first use). Enable it with:

    pip install -r requirements-torch.txt
    MODEL_BACKEND=torch fastapi dev app/main.py

It implements the same `predict(image, top_k)` interface as the scikit-learn
backend, so `app/main.py` does not change at all.

Sizing for a 6 GB laptop GPU (e.g. RTX 3050): MobileNetV3-Large (~5.5M params)
and ResNet18 (~11.7M params) both run comfortably on CPU (tens of ms per image)
and trivially on the GPU. For your OWN classes, fine-tune one of these
(transfer learning) in a separate training script, then load that checkpoint here.
"""
import torch
from PIL import Image
from torchvision.models import MobileNet_V3_Large_Weights, mobilenet_v3_large


class TorchImageNetClassifier:
    backend = "torch"
    input_description = "Any RGB photo; resized/cropped to 224x224 and normalized with ImageNet statistics."
    metrics: dict[str, float | int] = {}

    def __init__(self, device: str | None = None):
        weights = MobileNet_V3_Large_Weights.DEFAULT  # pretrained on ImageNet-1k
        self.device = device or ("cuda" if torch.cuda.is_available() else "cpu")
        self.model = mobilenet_v3_large(weights=weights).to(self.device)
        self.model.eval()  # inference mode: disables dropout, uses fixed batch-norm statistics
        # The weights object knows the EXACT preprocessing used in training - reuse it (no skew).
        self.transform = weights.transforms()
        self.labels: list[str] = list(weights.meta["categories"])
        self.model_version = f"mobilenet_v3_large-{weights.name}"

    @torch.inference_mode()  # no gradient bookkeeping -> faster, less memory
    def predict(self, image: Image.Image, top_k: int) -> list[tuple[str, float]]:
        batch = self.transform(image.convert("RGB")).unsqueeze(0).to(self.device)  # shape (1, 3, 224, 224)
        probabilities = torch.softmax(self.model(batch)[0], dim=0)
        scores, indices = torch.topk(probabilities, k=top_k)
        return [(self.labels[i], float(s)) for s, i in zip(scores.tolist(), indices.tolist())]
