import { HOUSEHOLDS, LIFESTYLES, PALETTES, SETTINGS, STYLES, labelOf } from "./options";
import type { Answers, DetectionResult, PaletteId, Setting, Style } from "./types";

export type RoofType = "flat" | "gable" | "aframe" | "shed";
export type WallTexture = "siding" | "logs" | "brick" | "stone" | "stucco";

export interface Colors {
  wall: string;
  roof: string;
  trim: string;
  door: string;
  accent: string;
}

export interface Driver {
  input: string;
  value: string;
  effect: string;
  source: "questionnaire" | "cv" | "default";
}

export interface HouseParams {
  style: Style;
  roof: RoofType;
  roofHeight: number;
  wallTexture: WallTexture;
  floors: number;
  floorHeight: number;
  width: number;
  depth: number;
  windows: number;
  doors: number;
  colors: Colors;
  setting: Setting;
  garage: boolean;
  pool: boolean;
  garden: boolean;
  office: boolean;
  balcony: boolean;
  patio: boolean;
  firepit: boolean;
  privacyHedge: boolean;
  chimney: boolean;
  shutters: boolean;
  /** Modern default: dark render panels with stone cladding accents. */
  modernPanels: boolean;
  drivers: Driver[];
}

const PALETTE_COLORS: Record<PaletteId, Colors> = {
  warm: { wall: "#d9c3a5", roof: "#7a3b2e", trim: "#f4ede1", door: "#5b3a29", accent: "#c8763d" },
  coastal: { wall: "#e8eef2", roof: "#3d5a73", trim: "#ffffff", door: "#2f6f8f", accent: "#8fb8c9" },
  monochrome: { wall: "#e5e5e5", roof: "#2b2b2b", trim: "#111111", door: "#1a1a1a", accent: "#9a9a9a" },
  bold: { wall: "#f2c14e", roof: "#264653", trim: "#ffffff", door: "#e76f51", accent: "#2a9d8f" },
};

const STYLE_ROOF: Record<Style, RoofType> = {
  modern: "flat",
  colonial: "gable",
  cabin: "aframe",
  minimalist: "shed",
};

const STYLE_TEXTURE: Record<Style, WallTexture> = {
  modern: "stucco",
  colonial: "siding",
  cabin: "logs",
  minimalist: "stucco",
};

const STYLE_FLOORS: Record<Style, number> = { modern: 2, colonial: 2, cabin: 1, minimalist: 1 };

const FOOTPRINT: Record<string, [number, number]> = {
  "1": [8, 6],
  "2": [9, 7],
  "3-4": [11, 8],
  "5+": [13, 9],
};

const ROOF_LABEL: Record<RoofType, string> = {
  flat: "flat roof with overhang",
  gable: "symmetric gable roof",
  aframe: "steep A-frame roof",
  shed: "single-slope shed roof",
};

const TEXTURE_LABEL: Record<WallTexture, string> = {
  siding: "wood clapboard siding",
  logs: "log walls",
  brick: "brick walls",
  stone: "stone walls",
  stucco: "smooth stucco walls",
};

export function deriveHouse(a: Answers, det: DetectionResult | null): HouseParams {
  const drivers: Driver[] = [];
  const src = (v: unknown) => (v === undefined ? "default" : "questionnaire") as Driver["source"];

  const style: Style = a.style ?? "modern";
  const roof = STYLE_ROOF[style];
  const shutters = style === "colonial";
  const chimney = style !== "minimalist";
  drivers.push({
    input: "Style",
    value: labelOf(STYLES, style)!,
    effect: `${ROOF_LABEL[roof]}${shutters ? ", window shutters" : ""}${
      style === "modern" ? ", stone column, cantilevered slabs and floor-to-ceiling glass" : chimney ? ", chimney" : ""
    }`,
    source: src(a.style),
  });

  let wallTexture = STYLE_TEXTURE[style];
  if (a.material && a.material !== "auto") {
    wallTexture = a.material === "wood" ? (style === "cabin" ? "logs" : "siding") : a.material;
  }
  const modernPanels = style === "modern" && (!a.material || a.material === "auto");
  drivers.push({
    input: "Material",
    value: a.material && a.material !== "auto" ? a.material : "Match style",
    effect: modernPanels ? "dark render panels with natural stone cladding" : TEXTURE_LABEL[wallTexture],
    source: a.material && a.material !== "auto" ? "questionnaire" : "default",
  });

  const paletteId: PaletteId = a.palette ?? "warm";
  const colors = PALETTE_COLORS[paletteId];
  drivers.push({
    input: "Color palette",
    value: labelOf(PALETTES, paletteId)!,
    effect: style === "modern" ? "facade, slab, door and accent colors" : "wall, roof, trim, door and accent colors",
    source: src(a.palette),
  });

  const household = a.household ?? "2";
  const [width, depth] = FOOTPRINT[household];
  drivers.push({
    input: "Household size",
    value: labelOf(HOUSEHOLDS, household)!,
    effect: `${width} m x ${depth} m footprint`,
    source: src(a.household),
  });

  const floors = a.floors ?? STYLE_FLOORS[style];
  drivers.push({
    input: "Floors",
    value: String(floors),
    effect: `${floors} storey${floors > 1 ? "s" : ""} tall`,
    source: a.floors ? "questionnaire" : "default",
  });

  const useCv = !!det && det.is_house;
  const lightDefault = { cozy: 4, balanced: 6, bright: 10 }[a.light ?? "balanced"];
  const windows = Math.min(useCv ? det!.windows : lightDefault, 30);
  drivers.push(
    useCv
      ? {
          input: "Windows",
          value: `${det!.windows} detected`,
          effect: `${windows} windows placed around the facade`,
          source: "cv",
        }
      : {
          input: "Windows",
          value: `Light preference: ${a.light ?? "balanced"}`,
          effect: `${windows} windows (no detection available)`,
          source: src(a.light),
        },
  );

  const detectedDoors = useCv ? det!.doors : 1;
  const doors = Math.max(1, Math.min(detectedDoors, 4));
  drivers.push({
    input: "Doors",
    value: useCv ? `${det!.doors} detected` : "Default",
    effect:
      detectedDoors < 1
        ? "1 door (every house needs an entrance)"
        : `${doors} door${doors > 1 ? "s" : ""}${detectedDoors > 4 ? " (capped at 4)" : ""}`,
    source: useCv ? "cv" : "default",
  });

  const setting = a.setting ?? "suburb";
  const settingEffect: Record<Setting, string> = {
    beach: "beach backdrop, sand and palm trees",
    forest: "woodland backdrop and pine trees",
    city: "city street backdrop, sidewalk and street trees",
    suburb: "garden backdrop, lawn, street and trees",
  };
  drivers.push({
    input: "Setting",
    value: labelOf(SETTINGS, setting)!,
    effect: settingEffect[setting],
    source: src(a.setting),
  });

  const has = (f: string) => a.features.includes(f as never);
  const lifestyle = a.lifestyle;
  const office = has("office") || lifestyle === "remote";
  const patio = lifestyle === "entertainer";
  const firepit = lifestyle === "outdoorsy";
  const privacyHedge = lifestyle === "quiet";
  if (lifestyle) {
    const lifeEffect = {
      quiet: "privacy hedge along the back yard",
      entertainer: "back patio with dining table",
      outdoorsy: "fire pit with benches",
      remote: "backyard office studio",
    }[lifestyle];
    drivers.push({ input: "Lifestyle", value: labelOf(LIFESTYLES, lifestyle)!, effect: lifeEffect, source: "questionnaire" });
  }

  const featureEffect: Record<string, string> = {
    garage: "attached garage and driveway",
    garden: "hedges, flower beds and trees",
    pool: "backyard pool with deck",
    office: "backyard office studio",
    balcony: floors > 1 ? "upper floor balcony with railing" : "raised front terrace (single storey)",
  };
  for (const f of a.features) {
    drivers.push({ input: "Must-have", value: f === "office" ? "home office" : f, effect: featureEffect[f], source: "questionnaire" });
  }

  const hasDemo = !!(a.demographics.ethnicity || a.demographics.ethnicityOther || a.demographics.ageRange);
  if (hasDemo) {
    drivers.push({
      input: "Demographics (optional)",
      value: "Provided",
      effect: "Recorded only. Not used to choose any design feature.",
      source: "questionnaire",
    });
  }

  const roofHeight = roof === "aframe" ? depth * 0.75 : roof === "gable" ? depth * 0.42 : roof === "shed" ? 1.4 : 0;

  return {
    style,
    roof,
    roofHeight,
    wallTexture,
    floors,
    floorHeight: 3,
    width,
    depth,
    windows,
    doors,
    colors,
    setting,
    garage: has("garage"),
    pool: has("pool"),
    garden: has("garden"),
    office,
    balcony: has("balcony"),
    patio,
    firepit,
    privacyHedge,
    chimney,
    shutters,
    modernPanels,
    drivers,
  };
}

/** Lightly suggests a style from setting and lifestyle (never from demographics). */
export function suggestStyle(a: Answers): Style | undefined {
  if (!a.setting) return undefined;
  if (a.setting === "forest") return "cabin";
  if (a.setting === "beach") return a.lifestyle === "entertainer" ? "modern" : "minimalist";
  if (a.setting === "city") return a.lifestyle === "quiet" ? "minimalist" : "modern";
  return "colonial";
}
