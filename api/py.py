"""Vercel Python function that runs the house detector in api/_detector.py.

GET  /api/py  -> {"ok": true}
POST /api/py  -> detector result (multipart field "file")
"""

import io
import json
import os
import sys
import tempfile

from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)


def _restore_skimage_stubs():
    """Vercel drops .pyi files from Python packages, but scikit-image's lazy_loader
    needs its __init__.pyi stubs at import time. Serve them from a bundled copy."""
    import lazy_loader

    with open(os.path.join(HERE, "_skimage_stubs.json")) as f:
        stubs = json.load(f)
    original = lazy_loader.attach_stub

    def attach_stub(package_name, filename):
        if not os.path.exists(os.path.splitext(filename)[0] + ".pyi"):
            key = package_name.replace(".", "/") + "/__init__.pyi"
            if key in stubs:
                path = os.path.join(tempfile.gettempdir(), "skimage_stubs", key)
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "w") as out:
                    out.write(stubs[key])
                return original(package_name, path)
        return original(package_name, filename)

    lazy_loader.attach_stub = attach_stub


_restore_skimage_stubs()
from _detector import detect  # noqa: E402

app = FastAPI(title="HouseVision detector")


@app.get("/api/py")
def health():
    return {"ok": True}


@app.post("/api/py")
async def detect_endpoint(file: UploadFile = File(...)):
    data = await file.read()
    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except UnidentifiedImageError:
        raise HTTPException(status_code=400, detail="That file is not an image.")
    return detect(image)
