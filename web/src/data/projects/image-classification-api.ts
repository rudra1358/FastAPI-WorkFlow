import type { Project } from '../../types/content';

import readme from '../../../../examples/ml/image-classification-api/README.md?raw';
import requirements from '../../../../examples/ml/image-classification-api/requirements.txt?raw';
import requirementsTorch from '../../../../examples/ml/image-classification-api/requirements-torch.txt?raw';
import trainPy from '../../../../examples/ml/image-classification-api/train.py?raw';
import configPy from '../../../../examples/ml/image-classification-api/app/config.py?raw';
import schemasPy from '../../../../examples/ml/image-classification-api/app/schemas.py?raw';
import imageIoPy from '../../../../examples/ml/image-classification-api/app/image_io.py?raw';
import preprocessingPy from '../../../../examples/ml/image-classification-api/app/preprocessing.py?raw';
import basePy from '../../../../examples/ml/image-classification-api/app/models/base.py?raw';
import sklearnClassifierPy from '../../../../examples/ml/image-classification-api/app/models/sklearn_classifier.py?raw';
import torchClassifierPy from '../../../../examples/ml/image-classification-api/app/models/torch_classifier.py?raw';
import mainPy from '../../../../examples/ml/image-classification-api/app/main.py?raw';
import conftestPy from '../../../../examples/ml/image-classification-api/tests/conftest.py?raw';
import testApiPy from '../../../../examples/ml/image-classification-api/tests/test_api.py?raw';
import testPreprocessingPy from '../../../../examples/ml/image-classification-api/tests/test_preprocessing.py?raw';
import indexHtml from '../../../../examples/ml/image-classification-api/frontend/index.html?raw';
import dockerfile from '../../../../examples/ml/image-classification-api/Dockerfile?raw';
import envExample from '../../../../examples/ml/image-classification-api/.env.example?raw';

const project: Project = {
  id: 'image-classification-api',
  title: 'Image Classification API',
  track: 'ml',
  level: 'advanced',
  levelLabel: 'Advanced',
  icon: 'Image',
  color: 'pink',
  summary:
    'Accept image uploads, validate them like a production service (type, size, real decodability, decompression bombs), preprocess them exactly like the training data and return the top-k classes with probabilities — with a tiny offline model by default and a pretrained MobileNetV3 behind the same interface.',
  objective:
    'Learn the parts of an image API that have nothing to do with deep learning but break most student projects: multipart uploads, never trusting the client’s Content-Type, identical preprocessing in training and serving, CPU-bound inference off the event loop, and a model interface that lets you swap a scikit-learn model for a PyTorch CNN without touching the routes.',
  features: [
    'POST /predict with UploadFile: returns the top-k labels and probabilities (top_k query parameter, 1–10)',
    'Upload validation: allowed Content-Type (415), empty file (400), size limit read safely (413), Pillow verify() for real decodability (400), detected format must match (415), pixel-count limit against decompression bombs (413)',
    'Preprocessing: transparency → white, grayscale, auto-invert dark-on-light, crop to the digit, pad to square, resize to 8x8, scale to 0–16',
    'train.py renders every training digit as a “user upload” and runs the SAME preprocessing → no training-serving skew (held-out accuracy 0.9917)',
    'ImageClassifier Protocol: SklearnDigitsClassifier (default, tested) and TorchImageNetClassifier (optional MobileNetV3-Large, not run in tests)',
    'Inference via run_in_threadpool so the event loop keeps serving other requests',
    'Draw-or-upload frontend with image preview and probability bars, served at /',
    '13 pytest tests that generate PNG/JPEG/GIF files in memory; Docker image built and run during verification',
  ],
  techStack: ['FastAPI 0.165', 'Pydantic 2 + pydantic-settings', 'Pillow 13', 'scikit-learn 1.9 (SVC + CalibratedClassifierCV)', 'NumPy', 'joblib', 'pytest', 'Docker', 'optional: PyTorch + torchvision'],
  prerequisites: ['file-uploads', 'loading-models-lifespan', 'training-serving-skew', 'separating-training-inference-code', 'prediction-probabilities', 'thread-pools'],
  architecture: {
    type: 'pipeline',
    title: 'From an uploaded file to top-k predictions',
    caption: 'Cheap checks first, expensive work last. Every stage can reject the request with a precise status code.',
    stages: [
      { id: 'upload', label: 'multipart upload', icon: 'Upload', color: 'sky', detail: 'The browser sends the image as multipart/form-data in a field called "file". FastAPI gives you an UploadFile: a file-like object plus filename and content_type.', output: 'digit.png (image/png, 1.1 KB)' },
      { id: 'read', label: 'Bounded read', icon: 'Ruler', color: 'amber', detail: 'await file.read(max + 1) reads at most one byte more than the limit, so a 5 GB upload can never fill the server memory. More than max bytes → 413.' },
      { id: 'decode', label: 'Validate & decode', icon: 'ShieldCheck', color: 'violet', detail: 'Content-Type allow-list (415), empty (400), Pillow verify() (400 if not an image), detected format must be PNG/JPEG/WebP (415), width × height limit (413).', output: 'PIL.Image 128x128 mode L' },
      { id: 'prep', label: 'Preprocess', icon: 'Wand2', color: 'teal', detail: 'Same function as in train.py: grayscale, invert if the background is light, crop to the ink, pad to a square, resize to 8x8, scale 0–255 → 0–16.', output: 'array shape (1, 64)' },
      { id: 'infer', label: 'Inference (thread pool)', icon: 'Cpu', color: 'emerald', detail: 'predict_proba gives one probability per class. It is CPU work, so it runs via run_in_threadpool and the event loop stays free.', output: '[0.0, ..., 0.8749]' },
      { id: 'topk', label: 'Top-k response', icon: 'ListOrdered', color: 'indigo', detail: 'argsort the probabilities, keep the k best, return labels + rounded scores + model version.', output: '{"top_k": [{"label": "9", "score": 0.8749}, ...]}' },
    ],
  },
  folderStructure: `image-classification-api/
├── train.py                  # TRAINING: load_digits -> same preprocessing -> SVM -> artifacts/
├── artifacts/                # created by train.py (gitignored)
│   ├── digits_model.joblib
│   └── digits_model.json     # version + metrics, human readable
├── app/                      # SERVING
│   ├── config.py             # limits + backend choice from env vars
│   ├── schemas.py            # response models
│   ├── image_io.py           # upload validation + safe decoding
│   ├── preprocessing.py      # SHARED by train.py and the API
│   ├── models/
│   │   ├── base.py           # ImageClassifier Protocol (the interface)
│   │   ├── sklearn_classifier.py   # default backend
│   │   └── torch_classifier.py     # OPTIONAL MobileNetV3 backend
│   └── main.py               # lifespan, routes
├── frontend/index.html       # draw or upload, preview, probability bars
├── tests/                    # PNGs generated in memory
├── requirements.txt
├── requirements-torch.txt    # optional
├── Dockerfile
└── .env.example`,
  steps: [
    {
      id: 'setup',
      title: '1. Create the project and install the CPU-only stack',
      body: `Everything in this project runs on any laptop without a GPU. We use scikit-learn’s **bundled** \`load_digits\` dataset (1,797 handwritten digits, 8x8 pixels), so there is nothing to download.

> **Deep learning in one paragraph:** a *convolutional neural network* (CNN) learns its own image features (edges, curves, shapes) from millions of photos. You don’t need one to learn how to *serve* an image model — the API is identical. We start with a tiny SVM and show the CNN swap at the end.`,
      code: [{ language: 'bash', code: `mkdir image-classification-api && cd image-classification-api
python -m venv .venv
.venv\\Scripts\\activate            # Windows (macOS/Linux: source .venv/bin/activate)
pip install "fastapi[standard]" pydantic-settings scikit-learn joblib numpy pillow python-multipart pytest` }],
    },
    {
      id: 'preprocess',
      title: '2. Write the preprocessing function FIRST (shared by training and serving)',
      body: `The model will only ever see 8x8 arrays with values 0–16, white digit on black. A real upload is a 200x200 RGB drawing with a black digit on white. \`to_digits_features()\` converts any image to the training format. Both train.py and the API import this one function — that is how you avoid **training-serving skew** (the model receiving differently prepared data in production than in training).`,
      code: [{ language: 'python', filename: 'app/preprocessing.py (excerpt)', code: `gray = image.convert("L")
if np.asarray(gray).mean() > 127:          # light background -> invert
    gray = ImageOps.invert(gray)
bbox = gray.point(lambda p: 255 if p > 40 else 0).getbbox()
if bbox:
    gray = gray.crop(bbox)                 # position in the picture no longer matters
...
small = square.resize((8, 8), Image.Resampling.BOX)
pixels = np.asarray(small, dtype=np.float64) / 255.0 * 16.0
return pixels.reshape(1, 64)` }],
    },
    {
      id: 'train',
      title: '3. Train with the same preprocessing and save a versioned artifact',
      body: `train.py renders every dataset digit as a big black-on-white image (what a user would upload) and pushes it through \`to_digits_features()\`. Only then does it train.

We need probabilities for top-k. In scikit-learn 1.9, \`SVC(probability=True)\` prints a **FutureWarning** (deprecated, removed in 1.11). The recommended replacement is \`CalibratedClassifierCV(SVC(), ensemble=False)\`, which learns how to turn SVM scores into probabilities.`,
      code: [{ language: 'bash', code: 'python train.py' }],
      output: `{
  "labels": ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
  "version": "digits-svc-20261205195636",
  "metrics": {
    "test_accuracy": 0.9917,
    "test_macro_f1": 0.9915,
    "n_train": 1437,
    "n_test": 360
  },
  "sklearn_version": "1.9.1"
}`,
    },
    {
      id: 'validate',
      title: '4. Validate uploads like an attacker is sending them',
      body: `\`image_io.decode_image()\` runs the checks from cheapest to most expensive and raises \`ImageValidationError(status_code, detail)\`:

1. Content-Type not in the allow-list → **415 Unsupported Media Type**
2. Empty → **400**, larger than the limit → **413 Content Too Large**
3. \`Image.open(...).verify()\` fails → **400** (it is not an image at all)
4. Pillow detects a different format than allowed (e.g. a GIF sent as image/png) → **415** — the header can lie
5. width × height above the limit → **413** (a 50 KB PNG can decode into gigabytes: a *decompression bomb*)

The route reads at most \`max_upload_bytes + 1\` bytes, so it can detect "too large" without reading a huge file into memory.`,
      code: [{ language: 'python', filename: 'app/main.py (excerpt)', code: `data = await file.read(settings.max_upload_bytes + 1)
try:
    image = decode_image(data, content_type=file.content_type, ...)
except ImageValidationError as exc:
    raise HTTPException(status_code=exc.status_code, detail=exc.detail) from None` }],
    },
    {
      id: 'interface',
      title: '5. Hide the model behind an interface',
      body: `\`ImageClassifier\` is a \`typing.Protocol\`: any class with \`backend\`, \`model_version\`, \`labels\`, \`metrics\` and \`predict(image, top_k)\` fits. The route never knows whether it is talking to scikit-learn or PyTorch. \`load_classifier()\` picks the implementation from the \`MODEL_BACKEND\` env var and imports PyTorch **lazily**, so the default install never needs it.`,
      code: [{ language: 'python', filename: 'app/models/base.py (excerpt)', code: `class ImageClassifier(Protocol):
    backend: str
    model_version: str
    labels: list[str]

    def predict(self, image: Image.Image, top_k: int) -> list[tuple[str, float]]: ...` }],
    },
    {
      id: 'route',
      title: '6. Load once in lifespan, infer in a thread pool',
      body: `The model is loaded once at startup (lifespan) and stored on \`app.state\`. Inference is CPU-bound: calling it directly inside \`async def\` would freeze the event loop for every other user, so we use \`await run_in_threadpool(classifier.predict, image, k)\`.`,
      code: [{ language: 'bash', code: `fastapi dev app/main.py
curl -F "file=@digit.png;type=image/png" "http://127.0.0.1:8000/predict?top_k=3"` }],
      output: `{"filename":"digit.png","backend":"sklearn","model_version":"digits-svc-20261205195636","image_size":[128,128],"top_k":[{"label":"9","score":0.8749},{"label":"5","score":0.1248},{"label":"3","score":0.0003}]}`,
    },
    {
      id: 'frontend',
      title: '7. Add the draw/upload frontend',
      body: `\`frontend/index.html\` is served at \`/\`. It lets you draw on a canvas (\`canvas.toBlob\`) or pick a file, shows a local preview with \`URL.createObjectURL\`, and sends a \`FormData\` with the field name **file** — it must match the parameter name in FastAPI, otherwise you get a 422 "Field required".`,
      code: [{ language: 'javascript', filename: 'frontend/index.html (excerpt)', code: `const form = new FormData();
form.append("file", blob, filename); // field name must match the "file" parameter
const res = await fetch("/predict?top_k=3", { method: "POST", body: form });` }],
    },
    {
      id: 'tests',
      title: '8. Test with images generated in memory',
      body: `The tests never touch a real image file. \`conftest.py\` trains a fresh model into a temp folder (session-scoped, so once per run) and \`png_bytes()\` saves Pillow images into a \`BytesIO\`. One test uploads 40 held-out digits through the full HTTP stack and requires ≥ 90% accuracy — an end-to-end check that training and serving preprocessing agree.`,
      code: [{ language: 'bash', code: 'pytest -q' }],
      output: `.............                                                            [100%]
13 passed in 1.05s`,
    },
    {
      id: 'torch',
      title: '9. (Optional) Swap in a pretrained CNN',
      body: `\`torch_classifier.py\` loads **MobileNetV3-Large** pretrained on ImageNet (1000 everyday classes: dogs, cars, coffee mugs…). It reuses \`weights.transforms()\` — the exact preprocessing used to train those weights — and runs under \`torch.inference_mode()\`.

On a laptop: MobileNetV3 (~5.5M parameters, ~22 MB of weights) and ResNet18 (~11.7M) run in tens of milliseconds per image on CPU and easily fit in 6 GB of VRAM. To recognise **your own** classes, fine-tune one of them in a separate training script (transfer learning) and load that checkpoint here.

This file was not executed during verification (PyTorch is not installed in the test environment).`,
      code: [{ language: 'bash', code: `pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
set MODEL_BACKEND=torch          # PowerShell: $env:MODEL_BACKEND="torch"
fastapi dev app/main.py` }],
    },
    {
      id: 'docker',
      title: '10. Containerise',
      body: `The Dockerfile installs the CPU stack and runs train.py **at build time**, so the artifact always matches the scikit-learn version inside the image. This image was built and run during verification (687 MB); the container answered /health and /predict with the same output as above.`,
      code: [{ language: 'bash', code: `docker build -t image-classifier .
docker run --rm -p 8000:8000 image-classifier` }],
      output: `{"status":"ok","backend":"sklearn"}`,
    },
  ],
  files: [
    { path: 'app/main.py', language: 'python', code: mainPy, explanation: 'Lifespan loads the classifier once; /predict does the bounded read, validation, thread-pool inference and builds the response. load_classifier() imports PyTorch only when MODEL_BACKEND=torch.' },
    { path: 'app/image_io.py', language: 'python', code: imageIoPy, explanation: 'All upload checks in one pure function (easy to unit test): content type, size, verify(), real format, pixel limit. Returns a loaded Pillow image.' },
    { path: 'app/preprocessing.py', language: 'python', code: preprocessingPy, explanation: 'The single source of truth for turning any image into the 64 features the model expects. Imported by BOTH train.py and the serving code.' },
    { path: 'app/models/base.py', language: 'python', code: basePy, explanation: 'The ImageClassifier Protocol — the contract every backend fulfils.' },
    { path: 'app/models/sklearn_classifier.py', language: 'python', code: sklearnClassifierPy, explanation: 'Default backend: loads the joblib bundle (model + labels + version + metrics), fails fast if the file is missing, returns the top-k classes using model.classes_.' },
    { path: 'app/models/torch_classifier.py', language: 'python', code: torchClassifierPy, explanation: 'OPTIONAL, not run in tests: pretrained MobileNetV3-Large from torchvision behind the same interface. Uses the GPU automatically if CUDA is available.' },
    { path: 'app/config.py', language: 'python', code: configPy, explanation: 'pydantic-settings: backend choice, model path and upload limits come from environment variables or .env.' },
    { path: 'app/schemas.py', language: 'python', code: schemasPy, explanation: 'Response models for /predict and /model-info (they also document the API in /docs).' },
    { path: 'train.py', language: 'python', code: trainPy, explanation: 'Training only: renders dataset digits as uploads, applies the shared preprocessing, trains a calibrated SVM, writes the artifact and a JSON metadata file.' },
    { path: 'tests/conftest.py', language: 'python', code: conftestPy, explanation: 'Trains a model into a temp dir once per session, points MODEL_PATH at it, clears the settings cache and starts the app with lifespan.' },
    { path: 'tests/test_api.py', language: 'python', code: testApiPy, explanation: 'End-to-end accuracy through HTTP, top-k ordering, JPEG/RGB support and every rejection path (415, 400, 413, 422).' },
    { path: 'tests/test_preprocessing.py', language: 'python', code: testPreprocessingPy, explanation: 'Unit tests: output shape/range, inversion symmetry, transparent PNGs.' },
    { path: 'frontend/index.html', language: 'html', code: indexHtml, explanation: 'Canvas drawing + file upload with preview; sends multipart/form-data and draws probability bars.' },
    { path: 'Dockerfile', language: 'dockerfile', code: dockerfile, explanation: 'CPU image that trains at build time and runs fastapi run.' },
    { path: 'requirements.txt', language: 'text', code: requirements, explanation: 'Default, CPU-only dependencies.' },
    { path: 'requirements-torch.txt', language: 'text', code: requirementsTorch, explanation: 'Optional PyTorch dependencies with CPU and CUDA install commands.' },
    { path: '.env.example', language: 'ini', code: envExample, explanation: 'All settings with defaults.' },
    { path: 'README.md', language: 'text', code: readme, explanation: 'Quick start and honest scope.' },
  ],
  endpoints: [
    { method: 'GET', path: '/health', description: 'Liveness + which backend is loaded.', response: `{"status":"ok","backend":"sklearn"}` },
    { method: 'GET', path: '/model-info', description: 'Model version, labels and held-out metrics.', response: `{"backend":"sklearn","model_version":"digits-svc-20261205195636","labels":["0","1","2","3","4","5","6","7","8","9"],"input_description":"Any image of ONE handwritten digit (0-9); converted to 8x8 grayscale, values 0-16.","metrics":{"test_accuracy":0.9917,"test_macro_f1":0.9915,"n_train":1437,"n_test":360}}` },
    { method: 'POST', path: '/predict?top_k=3', description: 'multipart/form-data with field "file" (PNG, JPEG or WebP). Returns the k most likely classes.', request: 'curl -F "file=@digit.png;type=image/png" "http://127.0.0.1:8000/predict?top_k=3"', response: `{"filename":"digit.png","backend":"sklearn","model_version":"digits-svc-20261205195636","image_size":[128,128],"top_k":[{"label":"9","score":0.8749},{"label":"5","score":0.1248},{"label":"3","score":0.0003}]}` },
    { method: 'POST', path: '/predict (wrong type)', description: 'A non-image Content-Type is rejected with 415.', request: 'curl -F "file=@README.md;type=text/markdown" http://127.0.0.1:8000/predict', response: `{"detail":"Unsupported content type 'text/markdown'. Allowed: image/png, image/jpeg, image/webp"}` },
    { method: 'POST', path: '/predict (fake image)', description: 'Claims image/png but is not decodable → 400.', request: 'curl -F "file=@README.md;type=image/png" http://127.0.0.1:8000/predict', response: `{"detail":"Could not decode the file as an image."}` },
    { method: 'POST', path: '/predict?top_k=20', description: 'Query validation (1–10) → 422.', response: `{"detail":[{"type":"less_than_equal","loc":["query","top_k"],"msg":"Input should be less than or equal to 10","input":"20","ctx":{"le":10}}]}` },
  ],
  testing: `\`\`\`bash
pytest -v
\`\`\`

\`\`\`text
tests/test_api.py::test_health_and_model_info PASSED
tests/test_api.py::test_accuracy_on_uploaded_pngs PASSED
tests/test_api.py::test_top_k_shape_and_order PASSED
tests/test_api.py::test_jpeg_and_rgb_images_are_accepted PASSED
tests/test_api.py::test_rejects_unsupported_content_type PASSED
tests/test_api.py::test_rejects_non_image_bytes_with_image_content_type PASSED
tests/test_api.py::test_rejects_lying_content_type PASSED
tests/test_api.py::test_rejects_too_large_file PASSED
tests/test_api.py::test_rejects_empty_file PASSED
tests/test_api.py::test_top_k_validation PASSED
tests/test_preprocessing.py::test_output_shape_and_range PASSED
tests/test_preprocessing.py::test_dark_on_light_and_light_on_dark_give_the_same_features PASSED
tests/test_preprocessing.py::test_transparent_png_is_flattened_on_white PASSED
============================== 13 passed in 1.00s ==============================
\`\`\`

**What is covered:** the full HTTP path with real (in-memory) PNG/JPEG/GIF files, every validation status code, and an end-to-end accuracy check (≥ 90% on 40 held-out digits uploaded as 96x96 PNGs) that would fail if training and serving preprocessing ever diverged.

**Not covered:** the optional PyTorch backend (not installed in the test environment).`,
  commonErrors: [
    { mistake: 'RuntimeError: Form data requires "python-multipart" to be installed', why: 'FastAPI needs python-multipart to parse UploadFile/Form fields. It is included in fastapi[standard] but not in plain fastapi.', fix: 'pip install python-multipart (or install "fastapi[standard]").' },
    { mistake: '422 {"detail":[{"type":"missing","loc":["body","file"]...}]}', why: 'The multipart field name does not match the parameter name, or you sent JSON instead of multipart/form-data.', fix: 'Send the file under the field name "file" (form.append("file", blob)). Do not set the Content-Type header manually with fetch — the browser adds the multipart boundary.' },
    { mistake: 'FutureWarning: The `probability` parameter was deprecated in 1.9', why: 'scikit-learn 1.9 deprecated SVC(probability=True).', fix: 'Wrap the SVM: CalibratedClassifierCV(SVC(), ensemble=False), as train.py does.' },
    { mistake: 'Great test accuracy, terrible predictions on real uploads', why: 'Training-serving skew: the model was trained on 8x8 dataset arrays but served preprocessed photos (or the colours were not inverted).', fix: 'Put preprocessing in one module, use it in BOTH train.py and the API, and test end-to-end with images that look like real uploads.' },
    { mistake: 'FileNotFoundError: Model file artifacts/digits_model.joblib not found', why: 'The artifact is gitignored and produced by training.', fix: 'Run python train.py before starting the API (the Dockerfile does this at build time).' },
    { mistake: 'PIL.Image.DecompressionBombError / server runs out of memory', why: 'A small compressed file can declare an enormous width × height.', fix: 'Check width × height after verify() and before load(), as image_io.py does (MAX_IMAGE_PIXELS).' },
    { mistake: 'Server becomes unresponsive while predicting', why: 'CPU-heavy inference called directly inside async def blocks the event loop.', fix: 'await run_in_threadpool(model.predict, ...) or make the route a plain def.' },
  ],
  deployment: `**1. CPU image (default backend)**

\`\`\`bash
docker build -t image-classifier .
docker run --rm -p 8000:8000 image-classifier
\`\`\`

This was built and run during verification. The image is ~690 MB (mostly NumPy/SciPy/scikit-learn).

**2. Render / Railway**

Push the folder to GitHub, create a new *Web Service* from the repo and choose "Docker". The platform sets \`PORT\`; change the CMD to \`fastapi run app/main.py --host 0.0.0.0 --port \${PORT:-8000}\` (shell form) if your platform requires it. The free/starter CPU instances are enough for the sklearn backend — check current pricing.

**3. CPU image vs CUDA image (PyTorch backend)**

- **CPU**: install the CPU wheels (\`--index-url https://download.pytorch.org/whl/cpu\`). Image ~1 GB. MobileNetV3/ResNet18 run in tens of ms per image — usually enough for a portfolio or low-traffic API, and CPU servers are much cheaper.
- **CUDA**: start from an \`nvidia/cuda\` or \`pytorch/pytorch\` runtime image, install the CUDA wheels, and run with \`docker run --gpus all\` (needs the NVIDIA Container Toolkit on the host). Images are several GB, and GPU instances cost far more — only worth it for big models or high traffic. Locally, an RTX 3050 (6 GB) is plenty for these models.
- Pre-download the weights at build time (e.g. run a script that instantiates the model) so containers don’t download them on every cold start.`,
  sourcePath: 'examples/ml/image-classification-api',
  scopeNote:
    'Default backend (fully implemented and tested): a calibrated scikit-learn SVM trained on the bundled 8x8 load_digits dataset — it recognises ONE handwritten digit per image. Its 0.99 accuracy is measured on held-out load_digits images, not real photos; thick, centred drawings work well, but in a quick manual check with four PIL-drawn digits only two were classified correctly, and photos of paper digits often fail. The PyTorch MobileNetV3 backend is real code behind the same interface but was not executed (PyTorch not installed in the verification environment). The frontend was written but not tested in a browser.',
};

export default project;
