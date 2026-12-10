"""Vercel Python function that runs the house detector in api/_detector.py.

GET  /api/py  -> {"ok": true}
POST /api/py  -> detector result (multipart field "file")
"""

import io
import os
import sys

from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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
