"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useHouse } from "@/lib/store";
import { DemoVideoButton } from "./DemoVideo";

const STEPS = [
  { href: "/detect", label: "Draw" },
  { href: "/questionnaire", label: "Questions" },
  { href: "/house", label: "3D House" },
];

export function SiteHeader() {
  const path = usePathname();
  const { answers, detection } = useHouse();
  const done = [!!detection?.is_house, !!detection?.is_house && !!answers.style, false];
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-neutral-900 text-xs text-white">HV</span>
          HouseVision
        </Link>
        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-1 text-sm">
            {STEPS.map((s, i) => {
              const active = path.startsWith(s.href);
              return (
                <Link
                  key={s.href}
                  href={s.href}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition ${
                    active ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
                  }`}
                >
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${
                      active ? "bg-white text-neutral-900" : done[i] ? "bg-emerald-600 text-white" : "bg-neutral-200 text-neutral-700"
                    }`}
                  >
                    {done[i] && !active ? "✓" : i + 1}
                  </span>
                  <span className="hidden sm:inline">{s.label}</span>
                </Link>
              );
            })}
          </nav>
          <Link
            href="/code"
            className={`rounded-full px-3 py-1.5 text-sm transition ${
              path.startsWith("/code") ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"
            }`}
          >
            My code
          </Link>
          <DemoVideoButton />
        </div>
      </div>
    </header>
  );
}
