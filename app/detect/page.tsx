"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DetectionOverlay } from "@/components/DetectionOverlay";
import { DrawingPad, type DrawingPadHandle } from "@/components/DrawingPad";
import { checkModel, detectHouse } from "@/lib/cv-api";
import { useHouse } from "@/lib/store";

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

const TIPS = [
  "Two straight walls going down to the ground line.",
  "A triangle roof whose two sides start at the tops of the walls.",
  "Windows as squares with a cross through the middle.",
  "A door as a tall rectangle standing on the ground line.",
];

export default function DrawPage() {
  const router = useRouter();
  const { detection, setDetection, imageDataUrl, setImageDataUrl, hydrated } = useHouse();
  const pad = useRef<DrawingPadHandle>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connected, setConnected] = useState<boolean | null>(null);
  const [editing, setEditing] = useState(true);

  useEffect(() => {
    checkModel().then(setConnected);
  }, []);

  useEffect(() => {
    if (hydrated && detection && imageDataUrl) setEditing(false);
    // Only decide the initial view once state has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const analyze = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      setImageDataUrl(await readAsDataUrl(file));
      setDetection(await detectHouse(file));
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Detection failed.");
    } finally {
      setLoading(false);
    }
  };

  const checkDrawing = async () => {
    if (!pad.current || pad.current.isEmpty()) {
      setError("Draw a house first.");
      return;
    }
    const file = await pad.current.toFile();
    if (file) await analyze(file);
  };

  const upload = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG, WEBP).");
      return;
    }
    await analyze(f);
  };

  const drawAgain = () => {
    setDetection(null);
    setEditing(true);
  };

  if (!hydrated) return null;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-neutral-500">Step 1 of 3</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Draw your house</h1>
          <p className="mt-2 max-w-2xl text-neutral-600">
            Sketch a house below. Our computer vision code checks that it is a house and counts the windows and doors. If it
            is a house, you move on to the questions.
          </p>
        </div>
        {connected !== null && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              connected ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
            }`}
          >
            {connected ? "Detector connected" : "Detector offline: sample results"}
          </span>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="mx-auto w-full max-w-[600px]">
          {editing ? (
            <>
              <DrawingPad ref={pad} initialImage={imageDataUrl} onChange={() => setError(null)} />
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={checkDrawing}
                  disabled={loading}
                  className="rounded-full bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-40"
                >
                  {loading ? "Checking..." : "Check my drawing"}
                </button>
                <button
                  type="button"
                  onClick={() => uploadRef.current?.click()}
                  disabled={loading}
                  className="text-sm text-neutral-600 underline"
                >
                  Or upload a photo of a drawing
                </button>
                <input
                  ref={uploadRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    upload(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </>
          ) : (
            imageDataUrl && (
              <div className="space-y-3">
                <DetectionOverlay src={imageDataUrl} boxes={detection?.boxes ?? []} />
                <div className="flex gap-4 text-xs text-neutral-500">
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> House</span>
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Window</span>
                  <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Door</span>
                </div>
              </div>
            )
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>

        <aside className="space-y-5">
          {!detection || editing ? (
            <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
              <h2 className="font-semibold">How to draw it so the detector sees it</h2>
              <ol className="mt-3 space-y-2 text-sm text-neutral-600">
                {TIPS.map((t, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-neutral-100 text-[11px] font-medium text-neutral-700">
                      {i + 1}
                    </span>
                    {t}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-xs text-neutral-500">Use the medium or thick pen and make the house fill most of the box.</p>
            </section>
          ) : (
            <section className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
              {detection.source !== "live" && (
                <p className="mb-3 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
                  Demo mode: the detector could not be reached, so these are sample results, not a real reading of your drawing.
                </p>
              )}
              <div
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  detection.is_house ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                }`}
              >
                {detection.is_house ? "Looks like a house!" : "That does not look like a house yet"}
              </div>
              {detection.is_house ? (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-sky-50 p-4">
                      <div className="text-3xl font-semibold text-sky-900">{detection.windows}</div>
                      <div className="text-sm text-sky-800">Windows</div>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-4">
                      <div className="text-3xl font-semibold text-amber-900">{detection.doors}</div>
                      <div className="text-sm text-amber-800">Doors</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => router.push("/questionnaire")}
                    className="mt-5 w-full rounded-full bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-neutral-700"
                  >
                    Next: answer a few questions
                  </button>
                </>
              ) : (
                <p className="mt-4 text-sm text-neutral-600">
                  The detector needs two walls and a triangle roof that meets them. Try drawing it again with the tips in mind.
                </p>
              )}
              <button
                type="button"
                onClick={drawAgain}
                className="mt-3 w-full rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-medium hover:bg-neutral-50"
              >
                Edit or redraw
              </button>
              <p className="mt-4 text-xs text-neutral-500">
                Source: {detection.source === "live" ? "your detector" : "sample detections"}
                {detection.note && <span className="block">{detection.note}</span>}
              </p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
