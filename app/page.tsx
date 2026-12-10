import Link from "next/link";

const STAGES = [
  {
    n: 1,
    title: "Draw a house",
    body: "Sketch a house on the drawing pad. Our computer vision code checks that it really is a house and counts the windows and doors.",
  },
  {
    n: 2,
    title: "Answer a few questions",
    body: "Once the drawing passes, tell us the style, setting, colors and features you want.",
  },
  {
    n: 3,
    title: "Explore it in 3D",
    body: "We build a realistic 3D house from your drawing and answers, with a breakdown of what drove each choice.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
      <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Computer Vision Final Project</p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
        From a sketch to a 3D home.
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-neutral-600">
        HouseVision combines classic computer vision with procedural 3D generation. Draw a house, tell us what you like, and
        explore the result in your browser.
      </p>
      <div className="mt-8">
        <Link href="/detect" className="rounded-full bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700">
          Start drawing
        </Link>
      </div>

      <div className="mt-16 grid gap-4 sm:grid-cols-3">
        {STAGES.map((s) => (
          <div key={s.n} className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-neutral-900 text-sm text-white">{s.n}</span>
            <h2 className="mt-4 text-lg font-semibold">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
