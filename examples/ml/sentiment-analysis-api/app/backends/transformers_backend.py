"""OPTIONAL backend: a pretrained DistilBERT model from the Hugging Face Hub.

NOT used by default and NOT run in tests: it needs PyTorch + transformers and
downloads ~270 MB on first start. Enable with:

    pip install -r requirements-transformers.txt
    SENTIMENT_BACKEND=transformers fastapi dev app/main.py

What is it? DistilBERT is a small "transformer" neural network (66M parameters) that
reads the whole sentence with context, so it handles negation ("not bad at all") far
better than word counts. This checkpoint was fine-tuned on SST-2 movie reviews and only
knows TWO labels (positive / negative) - there is no "neutral" class.
It runs fine on a laptop CPU (~20-50 ms per short text) and on a 6 GB GPU.
"""
from transformers import pipeline


class TransformersSentimentBackend:
    name = "transformers"
    metrics: dict[str, float | int] = {}

    def __init__(self, model_name: str, device: int | str | None = None):
        import torch

        if device is None:
            device = 0 if torch.cuda.is_available() else -1  # 0 = first GPU, -1 = CPU
        # top_k=None -> return scores for ALL labels, not only the best one.
        self.pipe = pipeline("sentiment-analysis", model=model_name, top_k=None, device=device)
        self.model_version = model_name
        self.labels = ["negative", "positive"]
        self.notes = "DistilBERT fine-tuned on SST-2 (binary: positive/negative, no neutral class)."

    def predict_proba(self, texts: list[str]) -> list[dict[str, float]]:
        # truncation=True: texts longer than the model's 512-token limit are cut instead of crashing.
        outputs = self.pipe(texts, truncation=True, batch_size=16)
        return [{item["label"].lower(): float(item["score"]) for item in scores} for scores in outputs]
