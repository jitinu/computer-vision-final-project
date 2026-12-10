"""FastAPI wrapper around detector.detect().

Run locally:   uvicorn app:app --port 8000
Endpoint:      POST /detect  (multipart field "file")
"""

import io

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

from detector import detect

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
