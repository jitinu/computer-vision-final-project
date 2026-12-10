# HouseVision: Computer Vision Final Project

A Next.js (React + TypeScript + Tailwind) website in three stages:

1. **Questionnaire** (`/questionnaire`): 10 questions about the house you want (setting, household size, lifestyle, architectural style, color palette, wall material, floors, natural light, must-have features) plus an optional demographics step.
2. **Detection** (`/detect`): upload a photo or drawing of a house. It is sent to a computer vision model (running in Google Colab) that confirms it is a house and counts windows and doors. Results are shown with bounding boxes.
3. **3D house** (`/house`): a procedurally generated 3D house built with `@react-three/fiber` and `@react-three/drei`, using the detected counts and questionnaire answers. A summary panel shows which input drove each feature.

There is no database. All state lives in React context in the browser (mirrored to `sessionStorage` so a page refresh does not lose it).

## Quick start

Requires Node.js 18.18 or newer (20+ recommended).

```bash
npm install
cp .env.example .env.local   # optional, see below
npm run dev
```

Open http://localhost:3000.

Without `NEXT_PUBLIC_CV_API_URL` the detect page runs in **demo mode** and returns sample detections from `lib/cv-api.ts`, so the whole site works without the live model. If the live model is configured but unreachable, it also falls back to sample detections and says so on screen.

Other scripts: `npm run build`, `npm run start`, `npm run lint`.

## How inputs map to the 3D house

| Input | Effect in 3D |
| --- | --- |
| Style | Roof shape (modern: flat, colonial: gable, cabin: steep A-frame, minimalist: single slope), window style, shutters, chimney, default wall material |
| Color palette | Wall, roof, trim, door and accent colors |
| Wall material | Procedural wall texture (wood siding / logs, brick, stone, stucco) |
| Household size | Footprint (8 x 6 m up to 13 x 9 m) |
| Floors | Number of storeys; windows are spread across floors |
| Windows / doors (CV) | Exact number of windows and doors placed on the facades (falls back to the natural light answer if no image was analyzed) |
| Setting | Ground, sky and surroundings (beach, pine forest, city blocks, suburban street) |
| Lifestyle | Patio (entertainer), fire pit (outdoorsy), privacy hedge (quiet), office studio (works from home) |
| Features | Garage + driveway, garden (hedges, flowers, trees), pool, office studio, balcony |
| Demographics | Optional and never required. Recorded only; not used to choose any design feature |

Key files: `lib/house-params.ts` (answers + detection to parameters), `components/house/layout.ts` (window and door placement), `components/house/House.tsx` and `Surroundings.tsx` (meshes).

## Connecting the Colab model (FastAPI + ngrok)

The site sends a `POST` request with `multipart/form-data` containing one field, `file` (the image), to the URL in `NEXT_PUBLIC_CV_API_URL`. It expects JSON shaped like this:

```json
{
  "is_house": true,
  "windows": 6,
  "doors": 1,
  "boxes": [
    { "label": "house",  "confidence": 0.95, "box": [40, 30, 980, 720] },
    { "label": "window", "confidence": 0.91, "box": [120, 200, 220, 330] },
    { "label": "door",   "confidence": 0.88, "box": [450, 480, 540, 720] }
  ]
}
```

- `box` is `[x1, y1, x2, y2]` in pixels of the uploaded image. Normalized values between 0 and 1 also work. (`bbox` or `xyxy` are accepted as key names, and `class`/`name` and `score`/`conf` as alternatives to `label` and `confidence`.)
- If `windows` or `doors` are missing, they are counted from `boxes`.
- Optional: `"annotated_image"` as a base64 PNG/JPEG (raw or `data:` URL) is shown next to the results.

### 1. Run a FastAPI server in Colab

```python
!pip install -q fastapi uvicorn python-multipart pyngrok nest_asyncio pillow

import io, threading
import nest_asyncio, uvicorn
from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pyngrok import ngrok

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],          # or your site URL, e.g. http://localhost:3000
    allow_methods=["*"],
    allow_headers=["*"],
)

# model = ...  # load your trained detector here (e.g. YOLO weights)

@app.post("/detect")
async def detect(file: UploadFile = File(...)):
    image = Image.open(io.BytesIO(await file.read())).convert("RGB")

    # Replace with your model. Example for an Ultralytics YOLO model:
    # results = model(image)[0]
    # boxes = [
    #     {"label": results.names[int(c)], "confidence": float(s), "box": [float(v) for v in b]}
    #     for b, s, c in zip(results.boxes.xyxy.tolist(), results.boxes.conf.tolist(), results.boxes.cls.tolist())
    # ]
    boxes = []

    windows = sum(b["label"] == "window" for b in boxes)
    doors = sum(b["label"] == "door" for b in boxes)
    is_house = any(b["label"] == "house" for b in boxes)
    return {"is_house": is_house, "windows": windows, "doors": doors, "boxes": boxes}

nest_asyncio.apply()
threading.Thread(target=lambda: uvicorn.run(app, host="0.0.0.0", port=8000), daemon=True).start()
```

### 2. Expose it with ngrok

Create a free account at https://dashboard.ngrok.com, copy your authtoken from https://dashboard.ngrok.com/get-started/your-authtoken, then in a new cell:

```python
ngrok.set_auth_token("YOUR_NGROK_AUTHTOKEN")
public_url = ngrok.connect(8000).public_url
print(public_url + "/detect")
```

### 3. Point the website at it

Put the printed URL (including `/detect`) in `.env.local`:

```bash
NEXT_PUBLIC_CV_API_URL=https://xxxx-xx-xx.ngrok-free.app/detect
```

Restart `npm run dev`. The detect page badge changes to "Live model connected". The site sends the `ngrok-skip-browser-warning` header so the free ngrok interstitial page does not block requests.

Notes:
- The ngrok URL changes every time you restart the tunnel on the free plan. Update `.env.local` and restart the dev server when it does.
- Colab sessions stop after inactivity. When that happens the site automatically falls back to sample detections.
- `NEXT_PUBLIC_` variables are embedded at build time. For a deployed site, set the variable in your hosting provider and redeploy.

## Project structure

```
app/
  page.tsx               Landing page
  questionnaire/page.tsx Multi-step questionnaire
  detect/page.tsx        Image upload + detection results
  house/page.tsx         3D house + summary panel
components/
  SiteHeader.tsx         Step navigation
  DetectionOverlay.tsx   Bounding boxes over the uploaded image
  house/                 3D scene (House, Surroundings, Nature, layout, HouseScene)
lib/
  store.tsx              React context (client-side state)
  cv-api.ts              Model API client + mock fallback
  house-params.ts        Maps answers + detections to 3D parameters
  options.ts             Questionnaire options
  textures.ts            Procedural canvas textures
```
