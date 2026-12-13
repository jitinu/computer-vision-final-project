import type { Style } from "./types";

export interface CultureMatch {
  style: Style;
  /** True when we have a model built for this culture, false when it is only the closest one. */
  exact: boolean;
  /** Short explanation shown under the culture box. */
  note: string;
}

interface Entry {
  words: string[];
  style: Style;
  exact: boolean;
  why?: string;
}

const ENTRIES: Entry[] = [
  { words: ["korea", "korean", "hanok", "south korea", "north korea"], style: "hanok", exact: true },
  { words: ["japan", "japanese", "minka", "okinawa"], style: "japanese", exact: true },
  { words: ["china", "chinese", "siheyuan"], style: "chinese", exact: true },
  { words: ["taiwan", "taiwanese", "hong kong", "macau", "macao", "cantonese", "hokkien"], style: "chinese", exact: false, why: "shares the upturned tile roofs and courtyard layout of southern Chinese houses" },
  { words: ["mongolia", "mongolian", "tibet", "tibetan", "bhutan", "bhutanese"], style: "chinese", exact: false, why: "closest roof shape we have, a ger or dzong is not built yet" },
  { words: ["thailand", "thai", "siam", "siamese"], style: "thai", exact: true },
  { words: ["laos", "lao", "laotian", "cambodia", "cambodian", "khmer", "myanmar", "burma", "burmese"], style: "thai", exact: false, why: "shares the steep stacked roofs and stilted wooden houses" },
  { words: ["vietnam", "vietnamese", "viet"], style: "vietnamese", exact: true },
  { words: ["philippines", "filipino", "filipina", "pinoy", "pinay", "bahay kubo", "tagalog"], style: "filipino", exact: true },
  { words: ["malaysia", "malaysian", "malay", "brunei", "singapore", "singaporean", "east timor", "timor"], style: "filipino", exact: false, why: "a rumah Melayu is also a raised timber house with a tall roof" },
  { words: ["indonesia", "indonesian", "bali", "balinese", "java", "javanese", "sumatra", "joglo"], style: "balinese", exact: true },
  { words: ["india", "indian", "haveli", "rajasthan", "punjab", "punjabi", "gujarat", "hindi", "tamil", "bengali", "kerala"], style: "indian", exact: true },
  { words: ["pakistan", "pakistani", "bangladesh", "bangladeshi", "sri lanka", "sri lankan", "nepal", "nepali", "afghanistan", "afghan"], style: "indian", exact: false, why: "shares carved balconies, arches and courtyard houses with the haveli" },
  { words: ["iran", "persian", "iraq", "arab", "arabic", "saudi", "uae", "emirati", "oman", "qatar", "morocco", "moroccan", "egypt", "egyptian", "turkey", "turkish", "lebanon", "lebanese", "syria", "jordan", "israel", "palestine"], style: "mediterranean", exact: false, why: "shares thick plastered walls, arches and courtyards" },
  { words: ["spain", "spanish", "italy", "italian", "greece", "greek", "portugal", "portuguese", "mexico", "mexican", "latin", "latino", "latina", "hispanic", "cuba", "puerto rico", "brazil", "argentina", "peru", "colombia", "chile"], style: "mediterranean", exact: false, why: "closest to Spanish colonial and Mediterranean houses with stucco walls and clay tile roofs" },
  { words: ["england", "english", "britain", "british", "uk", "germany", "german", "netherlands", "dutch", "belgium", "denmark", "swiss", "austria", "poland", "czech"], style: "tudor", exact: false, why: "closest to old northern European half-timbered houses" },
  { words: ["france", "french", "ireland", "irish", "scotland", "scottish", "wales", "welsh"], style: "victorian", exact: false, why: "closest to 19th century European houses" },
  { words: ["usa", "united states", "america", "american", "canada", "canadian", "australia", "new zealand"], style: "colonial", exact: false, why: "closest to traditional North American houses" },
  { words: ["norway", "norwegian", "sweden", "swedish", "finland", "finnish", "russia", "russian", "ukraine", "iceland", "alaska"], style: "cabin", exact: false, why: "closest to Nordic and Slavic log houses" },
];

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();

/** Finds the built style for a typed culture or country, or the closest one we have. */
export function matchCulture(input: string): CultureMatch | null {
  const text = ` ${normalize(input)} `;
  if (text.trim().length < 2) return null;
  for (const e of ENTRIES) {
    if (e.words.some((w) => text.includes(` ${w} `))) {
      return { style: e.style, exact: e.exact, note: e.why ?? "" };
    }
  }
  return null;
}
