# Image Classification API

Upload an image, get the top-k predicted classes with probabilities.

- **Default backend (runs anywhere, no GPU, no download):** a scikit-learn SVM trained on
  scikit-learn's bundled `load_digits` dataset (1,797 handwritten digits, 8x8 pixels).
  It recognises **one handwritten digit (0-9)** per image.
- **Optional backend:** a pretrained torchvision **MobileNetV3-Large** (ImageNet, 1000 classes)
  in `app/models/torch_classifier.py`, behind the same interface. Not installed or tested by default.

## Run it

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python train.py                  # writes artifacts/digits_model.joblib (+ .json metadata)
fastapi dev app/main.py          # open http://127.0.0.1:8000 (draw/upload page) or /docs
pytest -q                        # tests train their own model in a temp folder
```

## Optional: PyTorch backend

```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu   # or a CUDA build
set MODEL_BACKEND=torch          # PowerShell: $env:MODEL_BACKEND="torch"
fastapi dev app/main.py
```

The first start downloads the MobileNetV3 weights (~22 MB) into the torch cache.

## Honest scope

- The digits model was trained on tiny, centred, clean 8x8 digits. Thick, centred digits drawn
  on the page work well; photos of digits on paper with shadows will often fail.
  That is a data limitation, not an API limitation.
- Reported accuracy (~99%) is on held-out `load_digits` images, not on real-world photos.
