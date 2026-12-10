"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DetectionOverlay } from "@/components/DetectionOverlay";
import { CV_API_URL, detectHouse } from "@/lib/cv-api";
import { useHouse } from "@/lib/store";

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export default function DetectPage() {
  const router = useRouter();
  const { detection, setDetection, imageDataUrl, setImageDataUrl, hydrated } = useHouse();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setError("Please choose an image file (JPG, PNG, WEBP).");
      return;
    }
    setError(null);
    setFile(f);
    setDetection(null);
    setImageDataUrl(await readAsDataUrl(f));
  };

  const run = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      setDetection(await detectHouse(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Detection failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!hydrated) return null;

  const annotated =
    detection?.annotated_image &&
    (detection.annotated_image.startsWith("data:") ? detection.annotated_image : `data:image/png;base64,${detection.annotated_image}`);

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Detect windows and doors</h1>
          <p className="mt-2 max-w-2xl text-neutral-600">
            Upload a photo or drawing of a house. The model checks that it is a house and counts its windows and doors.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            CV_API_URL ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
          }`}
        >
          {CV_API_URL ? "Live model connected" : "Demo mode: sample detections"}
        </span>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div>
          {!imageDataUrl ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pick(e.dataTransfer.files?.[0]);
              }}
              className={`flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white transition ${
                dragging ? "border-neutral-900 bg-neutral-50" : "border-neutral-300 hover:border-neutral-500"
              }`}
            >
              <span className="text-lg font-medium">Drop an image here</span>
              <span className="mt-1 text-sm text-neutral-500">or click to browse (JPG, PNG, WEBP)</span>
            </button>
          ) : (
            <div className="space-y-3">
              <DetectionOverlay src={imageDataUrl} boxes={detection?.boxes ?? []} />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50"
                >
                  Choose another image
                </button>
                <button
                  type="button"
                  onClick={run}
                  disabled={!file || loading}
                  className="rounded-full bg-neutral-900 px-5 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-40"
                >
                  {loading ? "Analyzing..." : detection ? "Run again" : "Run detection"}
                </button>
              </div>
              {!file && detection && (
                <p className="text-xs text-neutral-500">Showing your previous result. Choose the image again to re-run detection.</p>
              )}
            </div>
          )}
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>

        <aside className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Results</h2>
          {!detection ? (
            <p className="mt-3 text-sm text-neutral-500">
              {imageDataUrl ? "Click Run detection to analyze the image." : "Upload an image to get started."}
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              <div
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  detection.is_house ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                }`}
              >
                {detection.is_house ? "House detected" : "No house detected in this image"}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-sky-50 p-4">
                  <div className="text-3xl font-semibold text-sky-900">{detection.windows}</div>
                  <div className="text-sm text-sky-800">Windows</div>
                </div>
                <div className="rounded-xl bg-amber-50 p-4">
                  <div className="text-3xl font-semibold text-amber-900">{detection.doors}</div>
                  <div className="text-sm text-amber-800">Doors</div>
                </div>
              </div>
              <div className="text-xs text-neutral-500">
                Source: {detection.source === "live" ? "live Colab model" : "sample detections (mock)"}
                {detection.note && <div className="mt-1">{detection.note}</div>}
              </div>
              {annotated && (
                <div>
                  <h3 className="mb-2 text-sm font-medium">Annotated image from model</h3>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={annotated} alt="Annotated by model" className="w-full rounded-lg" />
                </div>
              )}
              <button
                type="button"
                onClick={() => router.push("/house")}
                disabled={!detection.is_house}
                className="w-full rounded-full bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-neutral-700 disabled:opacity-40"
              >
                Build my 3D house
              </button>
              {!detection.is_house && (
                <p className="text-xs text-neutral-500">Try another image, or build with your questionnaire answers only.</p>
              )}
            </div>
          )}
          <div className="mt-6 border-t border-neutral-100 pt-4 text-sm">
            <Link href="/house" className="text-neutral-600 underline">
              Skip and use questionnaire answers only
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
