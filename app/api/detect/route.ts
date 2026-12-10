import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOCAL_URL = "http://127.0.0.1:8000/detect";

/**
 * Where the detector lives: CV_API_URL if set (e.g. Colab + ngrok), the Python function
 * at /api/py on Vercel, or the local cv-server during development.
 */
function modelUrl(req: Request) {
  const custom = (process.env.CV_API_URL || process.env.NEXT_PUBLIC_CV_API_URL || "").trim();
  if (custom) return { detect: custom, health: new URL("/", custom).toString() };
  if (process.env.VERCEL) {
    const url = new URL("/api/py", req.url).toString();
    return { detect: url, health: url };
  }
  return { detect: LOCAL_URL, health: new URL("/", LOCAL_URL).toString() };
}

const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const headers: Record<string, string> = {
  "ngrok-skip-browser-warning": "true",
  ...(bypass ? { "x-vercel-protection-bypass": bypass } : {}),
};

/** Reports whether the Python detector is reachable. */
export async function GET(req: Request) {
  const { health } = modelUrl(req);
  try {
    const res = await fetch(health, { headers, signal: AbortSignal.timeout(process.env.VERCEL ? 15_000 : 3000), cache: "no-store" });
    return NextResponse.json({ connected: res.status < 500 });
  } catch {
    return NextResponse.json({ connected: false });
  }
}

/** Forwards the drawing to the Python detector so the browser never needs its address. */
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
  }
  const out = new FormData();
  out.append("file", file, file instanceof File ? file.name : "drawing.png");
  try {
    const res = await fetch(modelUrl(req).detect, {
      method: "POST",
      body: out,
      headers,
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ error: `Model server returned ${res.status}` }, { status: 502 });
    }
    return NextResponse.json(await res.json());
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Model server unreachable (${reason})` }, { status: 503 });
  }
}
