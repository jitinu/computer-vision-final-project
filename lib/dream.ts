/** Things we can add to the 3D yard when someone mentions them in the "anything else" box. */
export type DreamExtra =
  | "pond"
  | "fountain"
  | "hammock"
  | "vegetables"
  | "fruit-trees"
  | "bench"
  | "swing"
  | "solar"
  | "fence"
  | "flowers"
  | "firepit"
  | "string-lights"
  | "pets"
  | "ramp";

export const DREAM_LABEL: Record<DreamExtra, string> = {
  pond: "koi pond",
  fountain: "fountain",
  hammock: "hammock",
  vegetables: "vegetable garden",
  "fruit-trees": "fruit trees",
  bench: "garden bench",
  swing: "swing set",
  solar: "solar panels",
  fence: "fence",
  flowers: "flower beds",
  firepit: "fire pit",
  "string-lights": "string lights",
  pets: "dog house",
  ramp: "step-free ramp",
};

const KEYWORDS: [DreamExtra, string[]][] = [
  ["pond", ["pond", "koi", "fish"]],
  ["fountain", ["fountain"]],
  ["hammock", ["hammock"]],
  ["vegetables", ["vegetable", "veggie", "herb", "farm", "grow food", "kitchen garden", "garden bed"]],
  ["fruit-trees", ["fruit", "orchard", "mango", "apple tree", "citrus", "lemon tree", "persimmon"]],
  ["bench", ["bench", "sit outside", "seating"]],
  ["swing", ["swing", "playground", "play area", "kids"]],
  ["solar", ["solar", "eco", "green energy", "sustainab"]],
  ["fence", ["fence", "gate"]],
  ["flowers", ["flower", "roses", "tulip", "blossom", "bougainvillea"]],
  ["firepit", ["fire pit", "firepit", "bonfire", "campfire"]],
  ["string-lights", ["lights", "lantern", "party", "bbq", "barbecue", "dinner outside"]],
  ["pets", ["dog", "puppy", "pet"]],
  ["ramp", ["wheelchair", "ramp", "accessible", "no stairs", "grandparent"]],
];

/** Picks out the yard extras mentioned in free text. Everything else is kept as a note. */
export function parseDream(text: string | undefined): DreamExtra[] {
  const t = ` ${(text ?? "").toLowerCase()} `;
  return KEYWORDS.filter(([, words]) => words.some((w) => t.includes(w))).map(([k]) => k);
}
