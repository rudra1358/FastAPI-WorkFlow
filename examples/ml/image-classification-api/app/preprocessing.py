"""Convert any uploaded image into the exact format the digits model was trained on.

scikit-learn's `load_digits` images are 8x8 grayscale, values 0-16,
with a WHITE (high value) digit on a BLACK (0) background. A photo or a
drawing from the browser is usually a dark digit on a light background, any
size, often in color - so we must transform it the same way every time.
If serving preprocessing differs from training preprocessing, accuracy
silently collapses (training-serving skew).
"""
import numpy as np
from PIL import Image, ImageOps


def to_digits_features(image: Image.Image) -> np.ndarray:
    """Return a (1, 64) float array in the 0-16 range, like `load_digits().data`."""
    # Flatten transparency onto white, then convert to 8-bit grayscale ("L").
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGBA")
        background = Image.new("RGBA", image.size, (255, 255, 255, 255))
        image = Image.alpha_composite(background, image)
    gray = image.convert("L")

    # Invert if the background is light (mean brightness above the middle).
    if np.asarray(gray).mean() > 127:
        gray = ImageOps.invert(gray)

    # Crop to the digit itself so position/size in the picture matters less.
    bbox = gray.point(lambda p: 255 if p > 40 else 0).getbbox()
    if bbox:
        gray = gray.crop(bbox)

    # Pad to a square (keeps the aspect ratio), add a small border like the original data.
    side = max(gray.size)
    square = Image.new("L", (side, side), 0)
    square.paste(gray, ((side - gray.width) // 2, (side - gray.height) // 2))
    square = ImageOps.expand(square, border=max(1, side // 8), fill=0)

    # Shrink to 8x8 (BOX averages pixels, similar to how the dataset was made).
    small = square.resize((8, 8), Image.Resampling.BOX)

    # Scale 0-255 -> 0-16 and flatten to one row of 64 features.
    pixels = np.asarray(small, dtype=np.float64) / 255.0 * 16.0
    return pixels.reshape(1, 64)
