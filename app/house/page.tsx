"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo } from "react";
import { deriveHouse } from "@/lib/house-params";
import { useHouse } from "@/lib/store";

const HouseScene = dynamic(() => import("@/components/house/HouseScene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-neutral-500">Loading 3D scene...</div>,
});

const SOURCE_STYLE = {
  questionnaire: "bg-neutral-900 text-white",
  cv: "bg-sky-600 text-white",
  default: "bg-neutral-200 text-neutral-700",
};
const SOURCE_LABEL = { questionnaire: "Answer", cv: "CV model", default: "Default" };

export default function HousePage() {
  const { answers, detection, hydrated, reset } = useHouse();
  const params = useMemo(() => deriveHouse(answers, detection), [answers, detection]);

  if (!hydrated) return null;
  const noAnswers = !answers.style && !answers.setting;

  return (
    <div className="mx-auto max-w-7xl px-5 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your 3D house</h1>
          <p className="mt-1 text-neutral-600">Drag to orbit, scroll to zoom, right-drag to pan.</p>
        </div>
        <div className="flex gap-2 text-sm">
          <Link href="/questionnaire" className="rounded-full border border-neutral-300 bg-white px-4 py-2 hover:bg-neutral-50">
            Edit answers
          </Link>
          <Link href="/detect" className="rounded-full border border-neutral-300 bg-white px-4 py-2 hover:bg-neutral-50">
            New image
          </Link>
          <button type="button" onClick={reset} className="rounded-full px-4 py-2 text-neutral-500 hover:bg-neutral-100">
            Start over
          </button>
        </div>
      </div>

      {(noAnswers || !detection) && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {noAnswers && (
            <>
              Showing default choices.{" "}
              <Link href="/questionnaire" className="font-medium underline">
                Complete the questionnaire
              </Link>{" "}
              to personalize it.{" "}
            </>
          )}
          {!detection && (
            <>
              No image analyzed yet, so window and door counts come from your preferences.{" "}
              <Link href="/detect" className="font-medium underline">
                Upload an image
              </Link>
              .
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="h-[62vh] min-h-[420px] overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm lg:h-[74vh]">
          <HouseScene params={params} />
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">At a glance</h2>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
              {[
                ["Windows", params.windows],
                ["Doors", params.doors],
                ["Floors", params.floors],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-neutral-50 py-3">
                  <dd className="text-2xl font-semibold">{v}</dd>
                  <dt className="text-xs text-neutral-500">{k}</dt>
                </div>
              ))}
            </dl>
            <div className="mt-4 flex items-center gap-2">
              {Object.entries(params.colors).map(([k, c]) => (
                <div key={k} className="flex flex-col items-center gap-1">
                  <span className="h-7 w-7 rounded-full border border-black/10" style={{ background: c }} />
                  <span className="text-[10px] capitalize text-neutral-500">{k}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm">
            <h2 className="font-semibold">What drove each feature</h2>
            <ul className="mt-3 divide-y divide-neutral-100">
              {params.drivers.map((d, i) => (
                <li key={i} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      {d.input}: <span className="font-normal capitalize text-neutral-600">{d.value}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${SOURCE_STYLE[d.source]}`}>
                      {SOURCE_LABEL[d.source]}
                    </span>
                  </div>
                  <p className="mt-1 text-neutral-500">{d.effect}</p>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
