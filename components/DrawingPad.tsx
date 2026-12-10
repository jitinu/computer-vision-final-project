"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

type Point = [number, number];
type Stroke = { points: Point[]; width: number; erase: boolean };

export interface DrawingPadHandle {
  toFile: () => Promise<File | null>;
  isEmpty: () => boolean;
}

const SIZE = 640;
const WIDTHS = [
  { id: "thin", px: 4 },
  { id: "medium", px: 7 },
  { id: "thick", px: 11 },
];

/** Square white canvas for sketching a house with pen, eraser, undo and clear. */
export const DrawingPad = forwardRef<DrawingPadHandle, { initialImage?: string | null; onChange?: () => void }>(
  function DrawingPad({ initialImage, onChange }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const strokes = useRef<Stroke[]>([]);
    const current = useRef<Stroke | null>(null);
    const base = useRef<HTMLImageElement | null>(null);
    const [width, setWidth] = useState(7);
    const [erase, setErase] = useState(false);
    const [count, setCount] = useState(0);

    const redraw = useCallback(() => {
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, SIZE, SIZE);
      if (base.current) ctx.drawImage(base.current, 0, 0, SIZE, SIZE);
      const all = current.current ? [...strokes.current, current.current] : strokes.current;
      for (const s of all) {
        ctx.strokeStyle = s.erase ? "#ffffff" : "#111111";
        ctx.lineWidth = s.erase ? s.width * 3 : s.width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        s.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        if (s.points.length === 1) ctx.lineTo(s.points[0][0] + 0.1, s.points[0][1]);
        ctx.stroke();
      }
    }, []);

    useEffect(() => {
      if (!initialImage) {
        redraw();
        return;
      }
      const img = new Image();
      img.onload = () => {
        base.current = img;
        setCount((c) => c + 1);
        redraw();
      };
      img.src = initialImage;
    }, [initialImage, redraw]);

    const pos = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
      const r = e.currentTarget.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * SIZE, ((e.clientY - r.top) / r.height) * SIZE];
    };

    const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      current.current = { points: [pos(e)], width, erase };
      redraw();
    };
    const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!current.current) return;
      current.current.points.push(pos(e));
      redraw();
    };
    const up = () => {
      if (!current.current) return;
      strokes.current.push(current.current);
      current.current = null;
      setCount((c) => c + 1);
      onChange?.();
      redraw();
    };

    const undo = () => {
      strokes.current.pop();
      setCount((c) => c + 1);
      onChange?.();
      redraw();
    };
    const clear = () => {
      strokes.current = [];
      base.current = null;
      setCount((c) => c + 1);
      onChange?.();
      redraw();
    };

    useImperativeHandle(ref, () => ({
      isEmpty: () => strokes.current.length === 0 && !base.current,
      toFile: () =>
        new Promise((resolve) => {
          const c = canvasRef.current;
          if (!c) return resolve(null);
          c.toBlob((b) => resolve(b ? new File([b], "drawing.png", { type: "image/png" }) : null), "image/png");
        }),
    }));

    const empty = count >= 0 && strokes.current.length === 0 && !base.current;

    return (
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            aria-label="Drawing canvas"
            className={`block aspect-square w-full touch-none ${erase ? "cursor-cell" : "cursor-crosshair"}`}
          />
          {empty && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-neutral-400">
              Draw your house here
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <div className="flex rounded-full border border-neutral-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setErase(false)}
              className={`rounded-full px-3 py-1.5 ${!erase ? "bg-neutral-900 text-white" : "text-neutral-600"}`}
            >
              Pen
            </button>
            <button
              type="button"
              onClick={() => setErase(true)}
              className={`rounded-full px-3 py-1.5 ${erase ? "bg-neutral-900 text-white" : "text-neutral-600"}`}
            >
              Eraser
            </button>
          </div>
          <div className="flex rounded-full border border-neutral-200 bg-white p-0.5">
            {WIDTHS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWidth(w.px)}
                aria-label={`${w.id} line`}
                className={`grid h-8 w-9 place-items-center rounded-full ${width === w.px ? "bg-neutral-900" : ""}`}
              >
                <span
                  className={`rounded-full ${width === w.px ? "bg-white" : "bg-neutral-700"}`}
                  style={{ width: w.px + 2, height: w.px + 2 }}
                />
              </button>
            ))}
          </div>
          <button type="button" onClick={undo} className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 hover:bg-neutral-50">
            Undo
          </button>
          <button type="button" onClick={clear} className="rounded-full border border-neutral-200 bg-white px-3 py-1.5 hover:bg-neutral-50">
            Clear
          </button>
        </div>
      </div>
    );
  },
);
