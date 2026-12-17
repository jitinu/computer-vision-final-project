import type { Metadata } from "next";

const COLAB = "https://colab.research.google.com/drive/11u4PEzB_1A95oXweqwJRpfhkof_FChYj?usp=sharing";

export const metadata: Metadata = { title: "My code · HouseVision" };

export default function CodePage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:py-24">
      <p className="text-sm font-medium uppercase tracking-widest text-neutral-500">Computer Vision Final Project</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">My code</h1>
      <p className="mt-5 text-lg text-neutral-600">
        The house detector that checks each drawing and counts its windows and doors is my code, written in Google Colab. Open the
        notebook to see and run the code.
      </p>
      <div className="mt-8 rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Google Colab notebook</h2>
        <a href={COLAB} target="_blank" rel="noreferrer" className="mt-2 block break-all text-sm text-blue-700 underline">
          {COLAB}
        </a>
        <a
          href={COLAB}
          target="_blank"
          rel="noreferrer"
          className="mt-5 inline-block rounded-full bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700"
        >
          Open in Colab
        </a>
      </div>
    </div>
  );
}
