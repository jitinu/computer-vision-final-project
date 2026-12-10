"""Quick self-check: draws a simple house and a non-house and runs the detector."""

import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "api"))
from _detector import detect  # noqa: E402


def house_drawing(windows=2, door=True, size=640, width=6):
    img = Image.new("RGB", (size, size), "white")
    d = ImageDraw.Draw(img)
    L, R, T, B = 140, 500, 300, 560
    d.line([(L, T), (L, B), (R, B), (R, T), (L, T)], fill="black", width=width)
    d.line([(L, T), ((L + R) // 2, 140), (R, T)], fill="black", width=width)
    xs = [175, 395][:windows]
    for x in xs:
        d.rectangle([x, 340, x + 75, 415], outline="black", width=width)
        d.line([(x, 377), (x + 75, 377)], fill="black", width=width)
        d.line([(x + 37, 340), (x + 37, 415)], fill="black", width=width)
    if door:
        d.line([(285, B), (285, 430), (355, 430), (355, B)], fill="black", width=width)
    return img


def scribble(size=640):
    img = Image.new("RGB", (size, size), "white")
    d = ImageDraw.Draw(img)
    d.ellipse([150, 150, 490, 490], outline="black", width=6)
    return img


if __name__ == "__main__":
    print("house:", detect(house_drawing()))
    print("circle:", detect(scribble()))
