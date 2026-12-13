import type { Colors, RoofType, WallTexture } from "./house-params";
import type { Style, Tradition } from "./types";

export interface StyleInfo {
  label: string;
  description: string;
  tradition: Tradition;
  roof: RoofType;
  wall: WallTexture;
  floors: number;
  /** Window width and height in meters. */
  window: [number, number];
  /** Authentic colors used when the palette is "Traditional". */
  colors: Colors;
  /** What the style adds to the 3D model, shown in the summary panel. */
  effect: string;
  chimney: boolean;
  shutters: boolean;
}

export const STYLE_INFO: Record<Style, StyleInfo> = {
  modern: {
    label: "Modern villa",
    description: "Flat roof, big glass, stone and clean lines",
    tradition: "contemporary",
    roof: "flat",
    wall: "stucco",
    floors: 2,
    window: [1.8, 2.2],
    colors: { wall: "#e5e5e5", roof: "#2b2b2b", trim: "#efe9dd", door: "#1a1a1a", accent: "#9a9a9a" },
    effect: "flat roof slab, stone column, cantilevered slabs and floor-to-ceiling glass",
    chimney: false,
    shutters: false,
  },
  minimalist: {
    label: "Minimalist",
    description: "One simple volume with a single sloped roof",
    tradition: "contemporary",
    roof: "shed",
    wall: "stucco",
    floors: 1,
    window: [1.5, 1.9],
    colors: { wall: "#f2f0eb", roof: "#3a3a3a", trim: "#ffffff", door: "#2b2b2b", accent: "#c9b79c" },
    effect: "single-slope roof, plain walls and wide windows",
    chimney: false,
    shutters: false,
  },
  hanok: {
    label: "Korean hanok",
    description: "Curved giwa tile roof, wood frame, paper doors, stone base",
    tradition: "east-asian",
    roof: "curved-hip",
    wall: "stucco",
    floors: 1,
    window: [1.1, 1.3],
    colors: { wall: "#efe6d2", roof: "#6a6e73", trim: "#7a5534", door: "#8a6a4a", accent: "#c8a46a" },
    effect: "curved giwa tile roof with lifted corners, wooden columns, hanji paper lattice doors, stone platform and maru porch",
    chimney: false,
    shutters: false,
  },
  japanese: {
    label: "Japanese traditional",
    description: "Low tiled roof, dark timber, shoji screens, engawa porch",
    tradition: "east-asian",
    roof: "curved-hip",
    wall: "stucco",
    floors: 1,
    window: [1.4, 1.5],
    colors: { wall: "#ece6da", roof: "#4f545a", trim: "#3b2a1e", door: "#c9b38c", accent: "#a33b2b" },
    effect: "kawara tile hip roof, dark timber frame, shoji paper screens, charred wood base and engawa veranda",
    chimney: false,
    shutters: false,
  },
  chinese: {
    label: "Chinese courtyard",
    description: "Sweeping upturned roof, red columns, lattice windows",
    tradition: "east-asian",
    roof: "curved-hip",
    wall: "stucco",
    floors: 1,
    window: [1.1, 1.4],
    colors: { wall: "#f1ede4", roof: "#50575d", trim: "#9e1b1b", door: "#9e1b1b", accent: "#d4a017" },
    effect: "sweeping upturned tile roof, red lacquered columns, lattice windows, red lanterns and stone platform",
    chimney: false,
    shutters: false,
  },
  thai: {
    label: "Thai house",
    description: "Steep gabled roof on stilts, teak walls, curved gable finials",
    tradition: "southeast-asian",
    roof: "gable",
    wall: "teak",
    floors: 1,
    window: [1.0, 1.3],
    colors: { wall: "#8a5a36", roof: "#8c3b25", trim: "#5a3a22", door: "#6b4226", accent: "#c9a14a" },
    effect: "very steep gabled roof with kalae finials, teak panel walls, raised floor on stilts and an open terrace",
    chimney: false,
    shutters: true,
  },
  vietnamese: {
    label: "Vietnamese house",
    description: "Low tiled roof with curled ridge ends, ochre walls, wooden veranda",
    tradition: "southeast-asian",
    roof: "curved-hip",
    wall: "stucco",
    floors: 1,
    window: [1.0, 1.3],
    colors: { wall: "#e2b552", roof: "#9b4a2c", trim: "#5c3b22", door: "#6e4a2a", accent: "#b23a2a" },
    effect: "low terracotta tile roof with curled ridge ends, ochre walls, wooden columns and a deep veranda",
    chimney: false,
    shutters: true,
  },
  filipino: {
    label: "Filipino bahay kubo",
    description: "Thatched nipa roof, bamboo walls, raised on stilts",
    tradition: "southeast-asian",
    roof: "hip",
    wall: "bamboo",
    floors: 1,
    window: [1.1, 1.0],
    colors: { wall: "#c9a96b", roof: "#8a7a52", trim: "#6b5434", door: "#8a6a3e", accent: "#4f7a3a" },
    effect: "tall thatched nipa roof, woven bamboo walls, stilts with a ladder stair and propped window awnings",
    chimney: false,
    shutters: false,
  },
  balinese: {
    label: "Balinese / Indonesian",
    description: "Tall thatched roof, red brick and carved stone, split temple gate",
    tradition: "southeast-asian",
    roof: "hip",
    wall: "brick",
    floors: 1,
    window: [1.0, 1.4],
    colors: { wall: "#b5583a", roof: "#6f6146", trim: "#4a3626", door: "#7a2e1f", accent: "#c9a14a" },
    effect: "tall alang-alang thatch roof, red brick walls with carved stone, raised stone base and a candi bentar split gate",
    chimney: false,
    shutters: false,
  },
  indian: {
    label: "Indian haveli",
    description: "Sandstone walls, carved jharokha balconies, domed chhatris",
    tradition: "south-asian",
    roof: "flat",
    wall: "sandstone",
    floors: 2,
    window: [0.9, 1.4],
    colors: { wall: "#d9a066", roof: "#b9784a", trim: "#f2e4c9", door: "#7a3e1d", accent: "#2f6e8f" },
    effect: "sandstone walls, carved jharokha bay balconies, domed chhatri pavilions, crenellated parapet and arched doorway",
    chimney: false,
    shutters: false,
  },
  victorian: {
    label: "Victorian",
    description: "Tall house with a round turret, porch and painted trim",
    tradition: "european",
    roof: "gable",
    wall: "siding",
    floors: 2,
    window: [0.9, 1.7],
    colors: { wall: "#86a39c", roof: "#4a4e57", trim: "#f4efe6", door: "#6d2e46", accent: "#c9a96e" },
    effect: "steep slate roof, round corner turret, front gable, covered porch and painted trim",
    chimney: true,
    shutters: false,
  },
  tudor: {
    label: "Tudor (old English)",
    description: "Half-timbered walls, steep gables, brick and big chimney",
    tradition: "european",
    roof: "gable",
    wall: "stucco",
    floors: 2,
    window: [1.0, 1.3],
    colors: { wall: "#efe8d8", roof: "#5a4636", trim: "#3a2a1e", door: "#4a3020", accent: "#8c2f2f" },
    effect: "dark half-timber frame on plaster, brick ground floor, steep front gable, leaded windows and a tall chimney",
    chimney: true,
    shutters: false,
  },
  mediterranean: {
    label: "Mediterranean villa",
    description: "White stucco, terracotta roof, arches and shutters",
    tradition: "european",
    roof: "hip",
    wall: "stucco",
    floors: 2,
    window: [0.95, 1.6],
    colors: { wall: "#f3e9d8", roof: "#b5562e", trim: "#ffffff", door: "#5c3b28", accent: "#2f5d50" },
    effect: "low terracotta tile roof, arched windows and loggia, wooden shutters, iron balconies and cypress trees",
    chimney: false,
    shutters: true,
  },
  colonial: {
    label: "Colonial",
    description: "Symmetric, gabled, shuttered windows, columned entry",
    tradition: "american",
    roof: "gable",
    wall: "siding",
    floors: 2,
    window: [0.95, 1.5],
    colors: { wall: "#f1ece2", roof: "#3f4448", trim: "#ffffff", door: "#2f3e2e", accent: "#2c3e50" },
    effect: "symmetric gable roof, window shutters, columned portico and chimney",
    chimney: true,
    shutters: true,
  },
  cabin: {
    label: "Log cabin",
    description: "Steep roof, log walls, stone chimney, front porch",
    tradition: "american",
    roof: "aframe",
    wall: "logs",
    floors: 1,
    window: [1.0, 1.2],
    colors: { wall: "#d9c3a5", roof: "#5a4a3e", trim: "#efe6d6", door: "#5b3a29", accent: "#7d4b2a" },
    effect: "steep A-frame roof, log walls, stone chimney and covered porch",
    chimney: true,
    shutters: false,
  },
};

export const TRADITION_INFO: Record<Tradition, { label: string; description: string }> = {
  contemporary: { label: "Contemporary", description: "Modern villa or minimalist" },
  "east-asian": { label: "East Asian", description: "Korean hanok, Japanese or Chinese" },
  "southeast-asian": { label: "Southeast Asian", description: "Thai, Vietnamese, Filipino or Balinese" },
  "south-asian": { label: "South Asian", description: "Indian haveli" },
  european: { label: "European", description: "Victorian, Tudor or Mediterranean" },
  american: { label: "American", description: "Colonial or log cabin" },
};

export function stylesFor(t: Tradition | undefined): Style[] {
  return (Object.keys(STYLE_INFO) as Style[]).filter((s) => !t || STYLE_INFO[s].tradition === t);
}

export const isEastAsian = (s: Style) => STYLE_INFO[s].tradition === "east-asian";
export const isSoutheastAsian = (s: Style) => STYLE_INFO[s].tradition === "southeast-asian";
/** Styles built around an exposed dark timber frame. */
export const isTimberFramed = (s: Style) => isEastAsian(s) || isSoutheastAsian(s);
export const isThatched = (s: Style) => s === "filipino" || s === "balinese";
