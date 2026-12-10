"""Local FastAPI wrapper around api/_detector.detect().

Run locally:   uvicorn app:app --port 8000
Endpoint:      POST /detect  (multipart field "file")
"""

import io
import os
import sys

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "api"))
from _detector import detect  # noqa: E402  (same detector the Vercel function uses)

app = FastAPI(title="HouseVision detector")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/")
def health():
    return {"ok": True}


@app.post("/detect")
async def detect_endpoint(file: UploadFile = File(...)):
    data = await file.read()
    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except UnidentifiedImageError:
        raise HTTPException(status_code=400, detail="That file is not an image.")
    return detect(image)
