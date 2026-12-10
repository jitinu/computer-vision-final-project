"use client";

import { StepGate } from "@/components/StepGate";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { suggestStyle } from "@/lib/house-params";
import { STYLE_INFO, stylesFor } from "@/lib/styles";
import {
  AGE_RANGES,
  ERAS,
  ETHNICITIES,
  FEATURES,
  FLOORS,
  HOUSEHOLDS,
  LIFESTYLES,
  LIGHTS,
  MATERIALS,
  PALETTES,
  SETTINGS,
  STYLES,
  TRADITIONS,
  labelOf,
  type Option,
} from "@/lib/options";
import { useHouse } from "@/lib/store";
import type { Answers, Feature } from "@/lib/types";

type SingleKey = "setting" | "household" | "lifestyle" | "tradition" | "style" | "era" | "palette" | "material" | "light";

type Step =
  | { kind: "single"; key: SingleKey; title: string; subtitle: string; options: Option<string>[] }
  | { kind: "floors"; title: string; subtitle: string }
  | { kind: "features"; title: string; subtitle: string }
  | { kind: "demographics"; title: string; subtitle: string }
  | { kind: "review"; title: string; subtitle: string };

const STEPS: Step[] = [
  { kind: "single", key: "setting", title: "Where would your house be?", subtitle: "Sets the landscape around your 3D house.", options: SETTINGS },
  { kind: "single", key: "household", title: "How many people will live there?", subtitle: "Determines the size of the footprint.", options: HOUSEHOLDS },
  { kind: "single", key: "lifestyle", title: "Which lifestyle fits you best?", subtitle: "Adds outdoor details that match how you live.", options: LIFESTYLES },
  {
    kind: "single",
    key: "tradition",
    title: "Which architecture do you love?",
    subtitle: "Pick the building tradition your house should come from.",
    options: TRADITIONS,
  },
  { kind: "single", key: "style", title: "Pick a house style", subtitle: "Sets the roof, walls, windows, doors and garden details.", options: STYLES },
  { kind: "single", key: "era", title: "How old should it feel?", subtitle: "A brand new build or a house with a long history.", options: ERAS },
  { kind: "single", key: "palette", title: "Choose the colors", subtitle: "Traditional uses the real colors of your style.", options: PALETTES },
  { kind: "single", key: "material", title: "Preferred wall material", subtitle: "Overrides the style default if you pick one.", options: MATERIALS },
  { kind: "floors", title: "How many floors?", subtitle: "Taller houses spread windows over more levels." },
  { kind: "single", key: "light", title: "How much natural light?", subtitle: "Used for the window count if no image is analyzed.", options: LIGHTS },
  { kind: "features", title: "Must-have features", subtitle: "Select all that apply, or none." },
  { kind: "demographics", title: "About you (optional)", subtitle: "Entirely optional. You can skip this step." },
  { kind: "review", title: "Review your answers", subtitle: "Everything look right?" },
];

function isAnswered(step: Step, a: Answers) {
  if (step.kind === "single") return a[step.key] !== undefined;
  if (step.kind === "floors") return a.floors !== undefined;
  return true;
}

function Card({ selected, onClick, title, description, children }: { selected: boolean; onClick: () => void; title: string; description?: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative rounded-xl border p-4 text-left transition ${
        selected ? "border-neutral-900 bg-neutral-900 text-white shadow-md" : "border-neutral-200 bg-white hover:border-neutral-400"
      }`}
    >
      <div className="font-medium">{title}</div>
      {description && <div className={`mt-1 text-sm ${selected ? "text-neutral-300" : "text-neutral-500"}`}>{description}</div>}
      {children}
    </button>
  );
}

export default function QuestionnairePage() {
  const router = useRouter();
  const { answers, updateAnswers, hydrated, detection } = useHouse();
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const isLast = i === STEPS.length - 1;
  const canNext = isAnswered(step, answers);
  const suggested = suggestStyle(answers);

  const toggleFeature = (f: Feature) =>
    updateAnswers({ features: answers.features.includes(f) ? answers.features.filter((x) => x !== f) : [...answers.features, f] });

  if (!hydrated) return null;
  if (!detection?.is_house) {
    return (
      <StepGate
        title="Draw your house first"
        body="The questions unlock once the detector confirms your drawing is a house."
        href="/detect"
        cta="Go to the drawing pad"
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <div className="mb-8">
        <div className="flex items-center justify-between text-sm text-neutral-500">
          <span>
            {step.kind === "review" ? "Review" : `Question ${i + 1} of ${STEPS.length - 1}`}
          </span>
          <span>{Math.round((i / (STEPS.length - 1)) * 100)}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-neutral-200">
          <div className="h-full rounded-full bg-neutral-900 transition-all" style={{ width: `${(i / (STEPS.length - 1)) * 100}%` }} />
        </div>
      </div>

      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{step.title}</h1>
      <p className="mt-2 text-neutral-600">{step.subtitle}</p>

      <div className="mt-8">
        {step.kind === "single" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {(step.key === "style" ? step.options.filter((o) => stylesFor(answers.tradition).includes(o.value as never)) : step.options).map((o) => {
              const pal = step.key === "palette" ? PALETTES.find((p) => p.value === o.value) : undefined;
              return (
                <Card
                  key={o.value}
                  selected={answers[step.key] === o.value}
                  onClick={() => {
                    const patch = { [step.key]: o.value } as Partial<Answers>;
                    if (step.key === "tradition" && answers.style && STYLE_INFO[answers.style].tradition !== o.value) patch.style = undefined;
                    updateAnswers(patch);
                  }}
                  title={o.label}
                  description={o.description}
                >
                  {step.key === "style" && suggested === o.value && (
                    <span className="absolute right-3 top-3 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                      Suggested
                    </span>
                  )}
                  {pal && pal.value === "traditional" && answers.style && (
                    <div className="mt-3 flex gap-1.5">
                      {Object.values(STYLE_INFO[answers.style].colors).map((c, k) => (
                        <span key={k} className="h-6 w-6 rounded-full border border-black/10" style={{ background: c }} />
                      ))}
                    </div>
                  )}
                  {pal && pal.swatch.length > 0 && (
                    <div className="mt-3 flex gap-1.5">
                      {pal.swatch.map((c) => (
                        <span key={c} className="h-6 w-6 rounded-full border border-black/10" style={{ background: c }} />
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {step.kind === "single" && step.key === "style" && suggested && (
          <p className="mt-4 text-sm text-neutral-500">
            Suggestion based on your setting. Pick whatever you like best.
          </p>
        )}

        {step.kind === "floors" && (
          <div className="grid gap-3 sm:grid-cols-3">
            {FLOORS.map((o) => (
              <Card
                key={o.value}
                selected={answers.floors === Number(o.value)}
                onClick={() => updateAnswers({ floors: Number(o.value) as 1 | 2 | 3 })}
                title={o.label}
                description={o.description}
              />
            ))}
          </div>
        )}

        {step.kind === "features" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map((o) => {
              const on = answers.features.includes(o.value);
              return (
                <Card key={o.value} selected={on} onClick={() => toggleFeature(o.value)} title={o.label} description={o.description}>
                  <span
                    className={`absolute right-3 top-3 grid h-5 w-5 place-items-center rounded border text-xs ${
                      on ? "border-white bg-white text-neutral-900" : "border-neutral-300"
                    }`}
                  >
                    {on ? "✓" : ""}
                  </span>
                </Card>
              );
            })}
          </div>
        )}

        {step.kind === "demographics" && (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-5">
            <p className="text-sm text-neutral-600">
              <span className="font-medium text-neutral-900">Optional.</span> These questions are not required to continue.
              Answers stay in your browser and are not used to choose any design feature of your house.
            </p>
            <label className="mt-5 block text-sm font-medium" htmlFor="ethnicity">
              Race / ethnicity <span className="font-normal text-neutral-500">(optional)</span>
            </label>
            <select
              id="ethnicity"
              value={answers.demographics.ethnicity ?? ""}
              onChange={(e) => updateAnswers({ demographics: { ...answers.demographics, ethnicity: e.target.value || undefined } })}
              className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5"
            >
              <option value="">Skip</option>
              {ETHNICITIES.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
            {answers.demographics.ethnicity === "Other (self-describe)" && (
              <input
                type="text"
                placeholder="Describe in your own words (optional)"
                value={answers.demographics.ethnicityOther ?? ""}
                onChange={(e) => updateAnswers({ demographics: { ...answers.demographics, ethnicityOther: e.target.value } })}
                className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2.5"
              />
            )}
            <label className="mt-5 block text-sm font-medium" htmlFor="age">
              Age range <span className="font-normal text-neutral-500">(optional)</span>
            </label>
            <select
              id="age"
              value={answers.demographics.ageRange ?? ""}
              onChange={(e) => updateAnswers({ demographics: { ...answers.demographics, ageRange: e.target.value || undefined } })}
              className="mt-2 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5"
            >
              <option value="">Skip</option>
              {AGE_RANGES.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
        )}

        {step.kind === "review" && (
          <dl className="divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white">
            {(
              [
                ["Setting", labelOf(SETTINGS, answers.setting), "setting"],
                ["Household", labelOf(HOUSEHOLDS, answers.household), "household"],
                ["Lifestyle", labelOf(LIFESTYLES, answers.lifestyle), "lifestyle"],
                ["Architecture", labelOf(TRADITIONS, answers.tradition), "tradition"],
                ["Style", labelOf(STYLES, answers.style), "style"],
                ["Age", labelOf(ERAS, answers.era), "era"],
                ["Colors", labelOf(PALETTES, answers.palette), "palette"],
                ["Material", labelOf(MATERIALS, answers.material), "material"],
                ["Floors", answers.floors ? String(answers.floors) : undefined, "floors"],
                ["Natural light", labelOf(LIGHTS, answers.light), "light"],
                ["Features", answers.features.length ? answers.features.map((f) => labelOf(FEATURES, f)).join(", ") : "None", "features"],
                [
                  "Demographics",
                  answers.demographics.ethnicity || answers.demographics.ageRange ? "Provided (not used for design)" : "Skipped",
                  "demographics",
                ],
              ] as [string, string | undefined, string][]
            ).map(([k, v, key]) => [k, v, STEPS.findIndex((st) => (st.kind === "single" ? st.key : st.kind) === key)] as const).map(([k, v, idx]) => (
              <div key={k as string} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
                <dt className="text-neutral-500">{k}</dt>
                <dd className="flex items-center gap-3 text-right font-medium">
                  {v ?? <span className="text-neutral-400">Not answered</span>}
                  <button type="button" onClick={() => setI(idx as number)} className="text-xs font-normal text-neutral-500 underline">
                    Edit
                  </button>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setI((x) => Math.max(0, x - 1))}
          disabled={i === 0}
          className="rounded-full px-5 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-30"
        >
          Back
        </button>
        <div className="flex items-center gap-3">
          {step.kind === "demographics" && (
            <button type="button" onClick={() => setI(i + 1)} className="text-sm text-neutral-500 underline">
              Skip this step
            </button>
          )}
          {isLast ? (
            <button
              type="button"
              onClick={() => router.push("/house")}
              className="rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-700"
            >
              Generate my 3D house
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setI(i + 1)}
              disabled={!canNext}
              className="rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
