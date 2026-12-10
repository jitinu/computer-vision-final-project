import type { DetectionBox, DetectionResult } from "./types";

const ENDPOINT = "/api/detect";

/** True when the Python detector (cv-server) answers. */
export async function checkModel(): Promise<boolean> {
  try {
    const res = await fetch(ENDPOINT, { cache: "no-store" });
    const data = await res.json();
    return !!data.connected;
  } catch {
    return false;
  }
}

/**
 * Sends the image to the Python detector through the /api/detect proxy as multipart field "file".
 * Falls back to sample detections when the detector is not running, so the site always works.
 */
export async function detectHouse(file: File): Promise<DetectionResult> {
  const form = new FormData();
  form.append("file", file);
  try {
    const res = await fetch(ENDPOINT, { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || `Server returned ${res.status}`);
    return normalizeResponse(data);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return mockDetect(file, `Detector not running (${reason}), showing sample detections.`);
  }
}

type RawBox = {
  label?: string;
  class?: string;
  name?: string;
  confidence?: number;
  score?: number;
  conf?: number;
  box?: number[];
  bbox?: number[];
  xyxy?: number[];
};

export function normalizeResponse(data: unknown): DetectionResult {
  const d = (data ?? {}) as Record<string, unknown>;
  const rawBoxes = Array.isArray(d.boxes) ? (d.boxes as RawBox[]) : [];
  const boxes: DetectionBox[] = rawBoxes
    .map((b): DetectionBox | null => {
      const coords = b.box ?? b.bbox ?? b.xyxy;
      if (!coords || coords.length < 4) return null;
      return {
        label: String(b.label ?? b.class ?? b.name ?? "object").toLowerCase(),
        confidence: b.confidence ?? b.score ?? b.conf,
        box: [coords[0], coords[1], coords[2], coords[3]] as [number, number, number, number],
      };
    })
    .filter((b): b is DetectionBox => b !== null);

  const countOf = (label: string) => boxes.filter((b) => b.label === label).length;
  const windows = typeof d.windows === "number" ? d.windows : countOf("window");
  const doors = typeof d.doors === "number" ? d.doors : countOf("door");

  return {
    is_house: typeof d.is_house === "boolean" ? d.is_house : boxes.length > 0,
    windows: Math.max(0, Math.round(windows)),
    doors: Math.max(0, Math.round(doors)),
    boxes,
    annotated_image: typeof d.annotated_image === "string" ? d.annotated_image : undefined,
    source: "live",
    note: typeof d.message === "string" ? d.message : undefined,
  };
}

function loadImageSize(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 1000, height: 750 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

/** Deterministic sample detections laid out on a plausible house facade. */
export async function mockDetect(file: File, note: string): Promise<DetectionResult> {
  const { width: W, height: H } = await loadImageSize(file);
  await new Promise((r) => setTimeout(r, 700));

  const seed = (file.size + file.name.length * 31) % 997;
  const perRow = 2 + (seed % 3); // 2-4 windows per row
  const rows = 1 + (seed % 2); // 1-2 rows
  const doors = 1 + (seed % 5 === 0 ? 1 : 0);

  const hx1 = W * 0.12, hy1 = H * 0.18, hx2 = W * 0.88, hy2 = H * 0.92;
  const boxes: DetectionBox[] = [{ label: "house", confidence: 0.94, box: [hx1, hy1, hx2, hy2] }];

  const hw = hx2 - hx1, hh = hy2 - hy1;
  const ww = hw * 0.11, wh = hh * 0.16;
  for (let r = 0; r < rows; r++) {
    const cy = hy1 + hh * (rows === 1 ? 0.5 : 0.32 + r * 0.33);
    // Bottom row leaves the center slot free for the door.
    const bottom = r === rows - 1;
    const slots = bottom ? perRow + 1 : perRow;
    const centerSlot = Math.floor(slots / 2);
    for (let i = 0; i < slots; i++) {
      if (bottom && i === centerSlot) continue;
      const cx = hx1 + (hw * (i + 1)) / (slots + 1);
      boxes.push({
        label: "window",
        confidence: 0.82 + ((seed + i * 7 + r) % 15) / 100,
        box: [cx - ww / 2, cy - wh / 2, cx + ww / 2, cy + wh / 2],
      });
    }
  }
  const dw = hw * 0.1, dh = hh * 0.3;
  for (let i = 0; i < doors; i++) {
    const cx = i === 0 ? hx1 + (hw * (Math.floor((perRow + 1) / 2) + 1)) / (perRow + 2) : hx2 - dw;
    boxes.push({
      label: "door",
      confidence: 0.88,
      box: [cx - dw / 2, hy2 - dh, cx + dw / 2, hy2],
    });
  }

  return {
    is_house: true,
    windows: boxes.filter((b) => b.label === "window").length,
    doors,
    boxes,
    source: "mock",
    note,
  };
}
