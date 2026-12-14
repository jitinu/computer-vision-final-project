# HouseVision: Computer Vision Final Project

A Next.js (React + TypeScript + Tailwind) website that turns a sketch into a 3D house:

1. **Draw** (`/detect`): the user draws a house on a drawing pad (or uploads a picture of one). The drawing is sent to the computer vision detector in `api/_detector.py`, which checks that it is a house and counts the windows and doors.
2. **Questions** (`/questionnaire`): only unlocked once the detector says the drawing is a house. The questions try to understand the person's ideal home: who lives there (kids, pets, older family, wheelchair users, guests), what matters most (privacy, views, gatherings, sustainability, low maintenance, a quiet retreat), the architecture they love, how old the house should feel, setting, colors, features, plus an optional demographics step. For architecture, users can type any culture or country. If a dedicated model exists (Korean hanok, Japanese, Chinese courtyard, Thai, Vietnamese, Filipino bahay kubo, Balinese / Indonesian, Indian haveli, Victorian, Tudor, Mediterranean, Colonial, cabin, modern, minimalist) the site offers it; otherwise it names the closest model and says it is not an exact match (`lib/cultures.ts`). Demographics never pick the style.
3. **3D house** (`/house`): only unlocked after the drawing passes and the questions are answered. A realistic 3D house built with `@react-three/fiber`, `@react-three/drei` and `@react-three/postprocessing`, driven by the detected counts and the answers. The front of the house follows the drawing: the wall proportions, roof pitch, number of window rows (floors) and the position and size of each window and door come from the detector boxes (`lib/drawing.ts`). A summary panel shows which input drove each feature.

If the drawing is not a house, the user is asked to redraw it. Opening the questions or the 3D page early shows a message pointing back to the previous step.

There is no database. All state lives in React context in the browser (mirrored to `sessionStorage` so a page refresh does not lose it).

## Quick start

Requires Node.js 18.18+ (20+ recommended) and Python 3.10+.

Terminal 1, the detector:

```bash
cd cv-server
pip install -r requirements.txt
uvicorn app:app --port 8000
```

Terminal 2, the website:

```bash
npm install
npm run dev
```

Open http://localhost:3000 and click **Start drawing**.

If the detector is not running, the draw page says "Detector offline: sample results" and uses sample detections from `lib/cv-api.ts`, so the rest of the site can still be demoed.

Other scripts: `npm run build`, `npm run start`, `npm run lint`.

## The detector (`api/_detector.py`)

`api/_detector.py` is the classic computer vision pipeline from the project notebook, wrapped in a function:

1. Fix EXIF orientation, flatten transparency onto white, convert to grayscale, resize to 256 x 256.
2. Canny edge detection (`sigma=1`).
3. Probabilistic Hough transform to find straight lines, run with three random seeds (1, 2, 3) and combined so fewer lines are missed.
4. **House check**: look for two vertical wall lines and two slanted roof lines that meet. If they are not found, the result is "not a house".
5. **Windows**: connected ink regions inside the walls and below the roof lines that are roughly square, have a closed frame on all four sides and a divider through the middle.
6. **Doors**: a horizontal top line (from a second Hough pass) with ink running down both of its ends to the ground line, at least 1.2 times taller than it is wide.

`cv-server/app.py` exposes it with FastAPI:

- `GET /` returns `{"ok": true}` (used for the "Detector connected" badge).
- `POST /detect` takes `multipart/form-data` with one field, `file`, and returns:

```json
{
  "is_house": true,
  "windows": 2,
  "doors": 1,
  "boxes": [
    { "label": "house",  "box": [0.21, 0.32, 0.77, 0.87] },
    { "label": "roof",   "box": [0.21, 0.22, 0.77, 0.45] },
    { "label": "window", "box": [0.27, 0.53, 0.39, 0.65] },
    { "label": "door",   "box": [0.44, 0.67, 0.56, 0.87] }
  ],
  "message": "Looks like a house! :)"
}
```

`box` is `[x1, y1, x2, y2]`, normalized 0 to 1. The `roof` box (peak to wall top) is optional and only used to match the roof pitch. Pixel coordinates also work, as do the key names `bbox`/`xyxy`, `class`/`name` and `score`/`conf`. An optional `annotated_image` (base64 PNG/JPEG) is shown if present.

Run `python3 cv-server/test_drawings.py` to check the detector on a generated house drawing (accepted) and a circle (rejected).

**Drawing tips** (also shown on the page): two straight vertical walls, a triangle roof on top, square windows, and a tall door touching the bottom.

### How the website talks to the detector

The browser posts the drawing to the site's own `/api/detect` route (`app/api/detect/route.ts`), which forwards it to:

1. `CV_API_URL` if it is set (for example a Colab + ngrok URL), otherwise
2. the Python function `api/py.py` at `/api/py` when running on Vercel, otherwise
3. the local `cv-server` at `http://127.0.0.1:8000/detect` during development.

The same `api/_detector.py` file is used locally and on Vercel. Because the request goes through the Next.js server, there are no CORS or ngrok warning-page issues in the browser.

## Deploying to Vercel

1. On https://vercel.com click **Add New... > Project** and import this GitHub repo.
2. Keep the defaults (framework Next.js, root directory `./`). No environment variables are needed.
3. Click **Deploy**.

Vercel builds the Next.js site and also deploys `api/py.py` as a Python function, using the root `pyproject.toml` and `uv.lock`. `vercel.json` keeps the Python bundle small. Every push to `main` redeploys automatically.

### Optional: run the detector in Colab instead

1. In Colab, upload `api/_detector.py` and `cv-server/app.py` into the same folder, then run:

   ```python
   !pip install -q fastapi uvicorn python-multipart scikit-image pyngrok nest_asyncio
   import threading, nest_asyncio, uvicorn
   from pyngrok import ngrok
   from app import app

   nest_asyncio.apply()
   threading.Thread(target=lambda: uvicorn.run(app, host="0.0.0.0", port=8000), daemon=True).start()
   ngrok.set_auth_token("YOUR_NGROK_AUTHTOKEN")  # free at https://dashboard.ngrok.com
   print(ngrok.connect(8000).public_url + "/detect")
   ```

2. Put the printed URL in `.env.local` and restart `npm run dev`:

   ```bash
   CV_API_URL=https://xxxx.ngrok-free.app/detect
   ```

The free ngrok URL changes each time the tunnel restarts, and Colab stops after inactivity. When the detector cannot be reached, the site falls back to sample detections.

## How inputs map to the 3D house

| Input | Effect in 3D |
| --- | --- |
| Windows / doors (CV) | Exact number of windows and doors placed on the facades |
| Architecture + style | **Korean hanok**: curved giwa tile roof with lifted corners, timber columns, hanji paper lattice doors, stone platform, maru porch, onggi jars. **Japanese**: tiled hip roof, dark charred wood, shoji screens, engawa veranda, stone lantern, gravel garden, stepping stones. **Chinese courtyard**: sweeping upturned roof with ridge ornaments, red lacquered columns, lattice windows, red lanterns. **Victorian**: turret, wraparound porch, cross gable, painted siding, picket fence. **Tudor**: steep cross gables, half-timbering over brick, tall chimney. **Mediterranean**: white stucco, terracotta hip roof, arched loggia, arched windows, iron railings, cypress trees. **Colonial**, **cabin**, **modern** and **minimalist** as before |
| House age | Brand new, lived in, or old and historic (weathered walls, mossy darker roof, overgrown planting) |
| Color palette | Facade, roof, trim, door and accent colors. "Traditional" uses the authentic colors of the chosen style |
| Wall material | Real photo-scanned textures: stone, brick, render, wood siding, logs |
| Household size | Footprint (8 x 6 m up to 13 x 9 m) |
| Floors | Number of storeys; windows are spread across floors |
| Setting | Real 360 degree sky lighting (HDRI) plus a sharp photo backdrop and ground: beach, forest, city, suburb, countryside |
| Lifestyle | Patio (entertainer), fire pit (outdoorsy), privacy hedge (quiet), office studio (works from home) |
| Features | Garage + driveway, garden (flower beds, bushes, trees), pool with loungers, office studio, balcony with glass railing |
| Demographics | Optional and never required. Recorded only; not used to choose any design feature |

### Realism

- Image-based lighting from free CC0 HDRIs (Poly Haven) in `public/hdri/`. The visible background is a separate sharp panorama (`public/hdri/*-bg.jpg`) projected onto a grounded skybox, so it is not blurry.
- PBR textures (color, normal, roughness) from Poly Haven and ambientCG in `public/textures/`, scaled to real-world size.
- Reflective physical glass, soft shadows, ambient occlusion (N8AO), bloom on LED strips, ACES tone mapping and a light vignette.
- Trees, palms and bushes built from instanced leaf cards.

All assets are CC0 (public domain), so they are free to use.

Key files: `lib/house-params.ts` (answers + detection to parameters), `components/house/layout.ts` (window and door placement), `components/house/materials.tsx` (textures and materials), `components/house/House.tsx`, `Surroundings.tsx` and `Vegetation.tsx` (meshes), `components/house/HouseScene.tsx` (lighting, camera, post-processing).

### Walk mode

On the 3D house page, **Walk around as a character** puts a character (the "X Bot" mannequin from Mixamo, as shipped in the three.js examples, `public/models/character.glb`) in front of the house. **Go inside** starts in the entrance hall.

- WASD or arrow keys walk, Shift runs, dragging the view looks around, V switches between third and first person, Esc leaves walk mode. On touch screens use the on-screen arrows.
- Walking into the front door (placed where the door was drawn) goes inside; walking back out of it goes outside.
- The interior is generated from the same house parameters (`components/house/interior/`): its size matches the house, its windows and door line up with the outside ones, rooms and furniture are laid out to fit, two-floor houses get a staircase you can climb, and floors and materials follow the chosen style.
- Walls, furniture, railings and stairs have collisions, and the camera slides in instead of passing through walls.

## Demo video

The **Demo video** button at the top of every page plays `public/demo/housevision-demo.mp4` (about 2 minutes, 1080p). It shows a drawing being checked by the detector, the questionnaire, the generated 3D house, a drone flight in through the front door and around the generated interior, and the character walking through the house.

Music: "Inspired" by Kevin MacLeod ([incompetech.com](https://incompetech.com)), licensed under [Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

## Project structure

```
app/
  page.tsx               Landing page
  detect/page.tsx        Step 1: drawing pad + detection results
  questionnaire/page.tsx Step 2: questions (needs a detected house)
  house/page.tsx         Step 3: 3D house + summary panel (needs both)
  api/detect/route.ts    Proxy to the Python detector
api/
  _detector.py           Computer vision house / window / door detector
  py.py                  Vercel Python function (FastAPI)
components/
  DrawingPad.tsx         Canvas drawing pad (pen, eraser, undo, clear)
  StepGate.tsx           "Finish the previous step first" message
  SiteHeader.tsx         Step navigation
  DetectionOverlay.tsx   Bounding boxes over the drawing
  house/                 3D scene
cv-server/
  app.py                 Local FastAPI server (uses api/_detector.py)
  test_drawings.py       Self-check
lib/
  store.tsx              React context (client-side state)
  cv-api.ts              Detector client + sample fallback
  styles.ts              Architecture styles: roof, walls, colors, details
  house-params.ts        Maps answers + detections to 3D parameters
  drawing.ts             Reads the drawn facade from the detector boxes
  cultures.ts            Typed culture -> built style or closest style
public/
  hdri/, textures/       CC0 lighting and material assets
```
