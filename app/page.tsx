import Link from "next/link";

const STAGES = [
  {
    n: 1,
    title: "Describe your home",
    body: "Ten quick questions about style, setting, palette and the features you cannot live without.",
    href: "/questionnaire",
  },
  {
    n: 2,
    title: "Detect from an image",
    body: "Upload a photo or drawing of a house. Our computer vision model confirms it is a house and counts windows and doors.",
    href: "/detect",
  },
  {
    n: 3,
    title: "Generate in 3D",
    body: "A procedural 3D house built from your answers and the detected counts, with a breakdown of what drove each choice.",
    href: "/house",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
      <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Computer Vision Final Project</p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
        From a photo and a few preferences to a 3D home.
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-neutral-600">
        HouseVision combines an object detection model with procedural 3D generation. Tell us what you like, show us a house,
        and explore the result in your browser.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/questionnaire" className="rounded-full bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700">
          Start the questionnaire
        </Link>
        <Link href="/house" className="rounded-full border border-neutral-300 bg-white px-6 py-3 text-sm font-medium hover:bg-neutral-50">
          Preview a sample house
        </Link>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-3">
        {STAGES.map((s) => (
          <Link key={s.n} href={s.href} className="group rounded-2xl border border-black/5 bg-white p-6 shadow-sm transition hover:shadow-md">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-neutral-900 text-sm text-white">{s.n}</span>
            <h2 className="mt-4 text-lg font-semibold">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{s.body}</p>
            <span className="mt-4 inline-block text-sm font-medium text-neutral-900 group-hover:underline">Open</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
