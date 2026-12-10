import Link from "next/link";

/** Shown when a step is opened before the previous one is finished. */
export function StepGate({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-neutral-600">{body}</p>
      <Link href={href} className="mt-6 inline-block rounded-full bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700">
        {cta}
      </Link>
    </div>
  );
}
