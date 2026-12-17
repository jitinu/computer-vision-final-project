import type { Metadata } from "next";

const COLAB = "https://colab.research.google.com/drive/1OnKX6A_V8zBDmipvqoVQYE-dRJ8hr6Ho?usp=sharing";

const WRITEUP = [
  "When I first started thinking about my computer vision final project, I wanted to find a way to connect what we learned in class with my research on human-AI creativity. I was interested in how AI and technology could help people express their own ideas rather than just generate something for them. I talked with Wes about a few different ideas involving creative art and eventually decided to focus on houses. My idea was to have people draw a simple house, use computer vision to understand parts of their drawing, and then use that drawing as a starting point for creating a more personalized version of their ideal home. I decided to start by building a program that could recognize a hand-drawn house and count its windows and doors.",
  "I started with Canny edge detection to find the outlines of the drawing, then used the probabilistic Hough transform to identify straight lines. From there, I wrote geometric conditions to check whether those lines formed two walls and a triangular roof. I also used connected-component labeling to find windows by looking for roughly rectangular shapes with horizontal dividers. For doors, I checked for a horizontal top and two sides extending toward the bottom of the house.",
  "I honestly underestimated how difficult this would be. Sometimes I would draw a house that looked completely normal, but the program wouldn't recognize it because Hough detected only part of a wall or split the roof into smaller lines. I experimented with different line lengths, gaps, and slope requirements, and eventually tried running Hough with multiple random seeds. This was superrrrrr annoying... Windows and doors also took a lot of trial and error, especially when they were drawn in different positions or with crooked lines. I even tried adding chimneys, but they sometimes interrupted the roof lines and caused the entire house detection to fail, so I decided to leave them out in the end. I also really wanted to add so many more things but realized it made things so much more complicated.",
  "The biggest technical thing I learned was that combining computer vision techniques is much harder than using them individually. Even if Canny correctly identifies an edge, that doesn't mean Hough will detect the line the way I expect, or that my geometric conditions will recognize the correct shape. Something that looks obvious to a person can be surprisingly difficult for a computer to identify which is what I learned throughout the whole semester. My code still doesn't work perfectly on every drawing, but working through these problems helped me understand both how these techniques work and their limitations. It also made me think more about my original research question of how technology can support human creativity. Rather than replacing someone's ideas, I truly wanted the technology to start with something they actually created and build from there.",
];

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

      <section className="mt-12">
        <h2 className="text-2xl font-semibold tracking-tight">Write-up</h2>
        <div className="mt-4 space-y-4 leading-relaxed text-neutral-700">
          {WRITEUP.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </section>
    </div>
  );
}
