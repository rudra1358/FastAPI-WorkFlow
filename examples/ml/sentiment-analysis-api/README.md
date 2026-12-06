# Sentiment Analysis API

Classify short review texts as **positive / neutral / negative**, one at a time or in batches.

- **Default backend:** TF-IDF (word + character n-grams) + LogisticRegression, trained by
  `train.py` on `data/reviews.csv` - 327 short, hand-written review sentences (110/109/108 per class).
- **Optional backend:** Hugging Face `distilbert-base-uncased-finetuned-sst-2-english`
  (`app/backends/transformers_backend.py`), same interface. Binary only (no neutral class).

## Run

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python train.py                    # prints a classification report and saves artifacts/
fastapi dev app/main.py            # http://127.0.0.1:8000 (UI) and /docs
pytest -q
```

## Honest metrics

The dataset is tiny and written for the demo. On the held-out 20% the model reaches
~0.62 accuracy, and 5-fold cross-validation on the training part gives ~0.49 +/- 0.06
(chance level for 3 balanced classes is 0.33). Expect mistakes on sarcasm
("Yeah great, it broke on day one") and on topics not in the data. For real use,
train on thousands of labelled examples from YOUR domain, or use the DistilBERT backend.

## Optional transformers backend

```bash
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install transformers
set SENTIMENT_BACKEND=transformers      # PowerShell: $env:SENTIMENT_BACKEND="transformers"
fastapi dev app/main.py                  # first start downloads ~270 MB from the Hugging Face Hub
```
