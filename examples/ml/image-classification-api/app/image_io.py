"""Turn raw upload bytes into a safe, decoded Pillow image - or raise a clear error.

Every check here protects the server: never trust the client's filename or
Content-Type header, never decode unbounded data.
"""
import io

from PIL import Image, UnidentifiedImageError

# Map Pillow's detected format to the MIME types we accept.
PILLOW_FORMAT_TO_MIME = {"PNG": "image/png", "JPEG": "image/jpeg", "WEBP": "image/webp"}


class ImageValidationError(Exception):
    """Raised for bad uploads. `status_code` says which HTTP error to return."""

    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def decode_image(
    data: bytes,
    *,
    content_type: str | None,
    allowed_content_types: tuple[str, ...],
    max_bytes: int,
    max_pixels: int,
) -> Image.Image:
    # 1) Cheap checks first: declared type and size.
    if content_type not in allowed_content_types:
        raise ImageValidationError(
            415, f"Unsupported content type {content_type!r}. Allowed: {', '.join(allowed_content_types)}"
        )
    if len(data) == 0:
        raise ImageValidationError(400, "The uploaded file is empty.")
    if len(data) > max_bytes:
        raise ImageValidationError(413, f"File too large. Maximum size is {max_bytes} bytes.")

    # 2) Can Pillow actually read it? verify() checks the file structure without decoding pixels.
    try:
        with Image.open(io.BytesIO(data)) as probe:
            probe.verify()
            detected = PILLOW_FORMAT_TO_MIME.get(probe.format or "")
            width, height = probe.size
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
        raise ImageValidationError(400, "Could not decode the file as an image.") from None

    # 3) The header said "image/png" - is it really one of our formats? (Content-Type can lie.)
    if detected not in allowed_content_types:
        raise ImageValidationError(415, "File content is not a supported image format.")

    # 4) Decompression-bomb guard: a tiny PNG can expand to gigabytes of pixels.
    if width * height > max_pixels:
        raise ImageValidationError(413, f"Image is {width}x{height}; maximum is {max_pixels} pixels.")

    # verify() leaves the image unusable, so open it again and load the pixels.
    image = Image.open(io.BytesIO(data))
    image.load()
    return image
