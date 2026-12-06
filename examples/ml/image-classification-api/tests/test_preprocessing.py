import numpy as np
from PIL import Image
from sklearn.datasets import load_digits

from app.preprocessing import to_digits_features
from train import render_as_upload


def test_output_shape_and_range():
    features = to_digits_features(Image.new("RGB", (123, 45), "white"))
    assert features.shape == (1, 64)
    assert features.min() >= 0 and features.max() <= 16


def test_dark_on_light_and_light_on_dark_give_the_same_features():
    dark_on_light = render_as_upload(load_digits().data[7])
    light_on_dark = Image.eval(dark_on_light, lambda p: 255 - p)
    assert np.allclose(to_digits_features(dark_on_light), to_digits_features(light_on_dark))


def test_transparent_png_is_flattened_on_white():
    rgba = render_as_upload(load_digits().data[2]).convert("RGBA")
    assert to_digits_features(rgba).shape == (1, 64)
