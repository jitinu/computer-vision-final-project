import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_URL = "http://127.0.0.1:8000/detect";

function modelUrl() {
  return (process.env.CV_API_URL || process.env.NEXT_PUBLIC_CV_API_URL || DEFAULT_URL).trim();
}

const headers = { "ngrok-skip-browser-warning": "true" };

/** Reports whether the Python detector is reachable. */
export async function GET() {
  const url = modelUrl();
  try {
    const res = await fetch(new URL("/", url), { headers, signal: AbortSignal.timeout(3000), cache: "no-store" });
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
    const res = await fetch(modelUrl(), {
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
