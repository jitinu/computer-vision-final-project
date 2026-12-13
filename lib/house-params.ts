import { ERAS, HOUSEHOLDS, LIFESTYLES, LIGHTS, OCCUPANTS, PALETTES, PRIORITIES, SETTINGS, labelOf } from "./options";
import { DREAM_LABEL, parseDream, type DreamExtra } from "./dream";
import { readDrawing, type DrawnFacade } from "./drawing";
import { matchCulture } from "./cultures";
import { STYLE_INFO, stylesFor } from "./styles";
import type { Answers, DetectionResult, Era, PaletteId, Setting, Style } from "./types";

export type RoofType = "flat" | "gable" | "aframe" | "shed" | "hip" | "curved-hip";
export type WallTexture = "siding" | "logs" | "brick" | "stone" | "stucco" | "teak" | "bamboo" | "sandstone";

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
  era: Era;
  roof: RoofType;
  roofHeight: number;
  /** Hip roofs: concave sag (0 = straight), corner lift in meters and eave overhang. */
  roofCurve: number;
  roofUpturn: number;
  roofOverhang: number;
  /** Height of the raised stone or wood platform the house stands on. */
  base: number;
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
  /** The drawn front facade; when set, front windows and doors follow it. */
  drawn: DrawnFacade | null;
  /** Windows per side or back wall per floor (the drawing only shows the front). */
  sideWindows: number;
  bigSideWindows: boolean;
  lowMaintenance: boolean;
  /** Yard extras from who lives there, priorities and free-text notes. */
  extras: DreamExtra[];
  drivers: Driver[];
}

const PALETTE_COLORS: Record<Exclude<PaletteId, "traditional">, Colors> = {
  warm: { wall: "#d9c3a5", roof: "#7a3b2e", trim: "#f4ede1", door: "#5b3a29", accent: "#c8763d" },
  coastal: { wall: "#e8eef2", roof: "#3d5a73", trim: "#ffffff", door: "#2f6f8f", accent: "#8fb8c9" },
  monochrome: { wall: "#e5e5e5", roof: "#2b2b2b", trim: "#111111", door: "#1a1a1a", accent: "#9a9a9a" },
  bold: { wall: "#f2c14e", roof: "#264653", trim: "#ffffff", door: "#e76f51", accent: "#2a9d8f" },
};

const FOOTPRINT: Record<string, [number, number]> = {
  "1": [8, 6],
  "2": [9, 7],
  "3-4": [11, 8],
  "5+": [13, 9],
};

const ROOF_SHAPE: Partial<Record<Style, { curve: number; upturn: number; overhang: number; height: number; base: number }>> = {
  hanok: { curve: 0.75, upturn: 0.75, overhang: 1.5, height: 0.37, base: 0.7 },
  japanese: { curve: 0.4, upturn: 0.25, overhang: 1.3, height: 0.33, base: 0.55 },
  chinese: { curve: 0.9, upturn: 1.1, overhang: 1.7, height: 0.42, base: 0.6 },
  mediterranean: { curve: 0, upturn: 0, overhang: 0.6, height: 0.3, base: 0 },
  vietnamese: { curve: 0.35, upturn: 0.45, overhang: 1.4, height: 0.36, base: 0.35 },
  filipino: { curve: 0.15, upturn: 0, overhang: 1.0, height: 0.62, base: 1.5 },
  balinese: { curve: 0.25, upturn: 0, overhang: 1.3, height: 0.58, base: 0.75 },
};

/** Raised floor height for houses on stilts or platforms without a hip roof. */
const BASE_HEIGHT: Partial<Record<Style, number>> = { thai: 1.9 };

const TEXTURE_LABEL: Record<WallTexture, string> = {
  siding: "wood clapboard siding",
  logs: "log walls",
  brick: "brick walls",
  stone: "stone walls",
  stucco: "smooth stucco walls",
  teak: "teak wood panel walls",
  bamboo: "woven bamboo walls",
  sandstone: "carved sandstone walls",
};

export function deriveHouse(a: Answers, det: DetectionResult | null): HouseParams {
  const drivers: Driver[] = [];
  const src = (v: unknown) => (v === undefined ? "default" : "questionnaire") as Driver["source"];

  const style: Style = a.style ?? "modern";
  const info = STYLE_INFO[style];
  const roof = info.roof;
  const { shutters, chimney } = info;
  const culture = a.culture?.trim();
  if (culture) {
    const match = matchCulture(culture);
    drivers.push({
      input: "Culture you typed",
      value: culture,
      effect:
        match && match.exact && match.style === style
          ? `built as a ${info.label}`
          : `no dedicated ${culture} model yet, so it uses the ${info.label} you picked`,
      source: "questionnaire",
    });
  }
  drivers.push({ input: "Style", value: info.label, effect: info.effect, source: src(a.style) });

  const era: Era = a.era ?? "new";
  drivers.push({
    input: "Age",
    value: labelOf(ERAS, era)!,
    effect: { new: "clean, freshly painted materials", classic: "slightly weathered walls and roof", historic: "weathered walls, mossy roof and overgrown planting" }[era],
    source: src(a.era),
  });

  let wallTexture = info.wall;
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

  const paletteId: PaletteId = a.palette ?? "traditional";
  const colors = paletteId === "traditional" ? info.colors : PALETTE_COLORS[paletteId];
  drivers.push({
    input: "Color palette",
    value: labelOf(PALETTES, paletteId)!,
    effect: paletteId === "traditional" ? `traditional ${info.label} colors` : "wall, roof, trim, door and accent colors",
    source: src(a.palette),
  });

  const useCv = !!det && det.is_house;
  const drawing = useCv ? readDrawing(det) : null;

  const floors = a.floors ?? drawing?.rows ?? info.floors;
  drivers.push({
    input: "Floors",
    value: String(floors),
    effect: a.floors
      ? `${floors} storey${floors > 1 ? "s" : ""} tall${drawing && drawing.rows !== floors ? ` (your drawing shows ${drawing.rows})` : ""}`
      : drawing
        ? `${floors} storey${floors > 1 ? "s" : ""}, one per row of windows in your drawing`
        : `${floors} storey${floors > 1 ? "s" : ""} tall`,
    source: a.floors ? "questionnaire" : drawing ? "cv" : "default",
  });

  const household = a.household ?? "2";
  const [baseWidth, depth] = FOOTPRINT[household];
  // A wide drawing makes a wider house and a tall, narrow one a narrower house.
  const widthScale = drawing ? Math.min(1.4, Math.max(0.7, 0.75 / (drawing.aspect / Math.max(1, drawing.rows)))) : 1;
  const width = Math.round(baseWidth * widthScale * 2) / 2;
  drivers.push({
    input: "Household size",
    value: labelOf(HOUSEHOLDS, household)!,
    effect: `${depth} m deep footprint`,
    source: src(a.household),
  });
  if (drawing) {
    drivers.push({
      input: "Drawing shape",
      value: widthScale > 1.05 ? "Wide" : widthScale < 0.95 ? "Narrow" : "Balanced",
      effect: `${width} m wide front, matching the width-to-height of your drawing`,
      source: "cv",
    });
  }

  const lightDefault = { cozy: 4, balanced: 6, bright: 10 }[a.light ?? "balanced"];
  const windows = Math.min(useCv ? det!.windows : lightDefault, 30);
  const priorities = a.priorities ?? [];
  const sideWindows = { cozy: 1, balanced: 2, bright: 3 }[a.light ?? "balanced"] + (priorities.includes("views") ? 1 : 0);
  drivers.push(
    useCv
      ? {
          input: "Windows",
          value: `${det!.windows} detected`,
          effect: drawing
            ? `front wall gets your ${windows} window${windows === 1 ? "" : "s"} at the spots and sizes you drew`
            : `${windows} windows placed around the facade`,
          source: "cv",
        }
      : {
          input: "Windows",
          value: `Light preference: ${a.light ?? "balanced"}`,
          effect: `${windows} windows (no detection available)`,
          source: src(a.light),
        },
  );
  if (drawing) {
    drivers.push({
      input: "Side and back windows",
      value: labelOf(LIGHTS, a.light ?? "balanced")!,
      effect: `about ${sideWindows} per wall per floor${priorities.includes("views") ? ", larger for the views" : ""} (your drawing only shows the front)`,
      source: src(a.light),
    });
  }

  const detectedDoors = useCv ? det!.doors : 1;
  const doors = Math.max(1, Math.min(detectedDoors, 4));
  drivers.push({
    input: "Doors",
    value: useCv ? `${det!.doors} detected` : "Default",
    effect:
      detectedDoors < 1
        ? "1 door (every house needs an entrance)"
        : drawing
          ? `${doors} door${doors > 1 ? "s" : ""} on the front, where you drew ${doors > 1 ? "them" : "it"}`
          : `${doors} door${doors > 1 ? "s" : ""}${detectedDoors > 4 ? " (capped at 4)" : ""}`,
    source: useCv ? "cv" : "default",
  });

  const setting = a.setting ?? "suburb";
  const settingEffect: Record<Setting, string> = {
    beach: "beach backdrop, sand and palm trees",
    forest: "woodland backdrop and pine trees",
    city: "city street backdrop, sidewalk and street trees",
    suburb: "garden backdrop, lawn, street and trees",
    countryside: "meadow backdrop, open fields and scattered trees",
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
  const livesWith = a.livesWith ?? [];
  const dreamExtras = parseDream(a.dream);
  const patio = lifestyle === "entertainer" || livesWith.includes("guests") || priorities.includes("gatherings") || dreamExtras.includes("string-lights");
  const firepit = lifestyle === "outdoorsy" || dreamExtras.includes("firepit");
  const privacyHedge = lifestyle === "quiet" || priorities.includes("privacy");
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
    balcony:
      floors > 1
        ? style === "mediterranean"
          ? "upper terrace with iron railing over the loggia"
          : "upper floor balcony with railing"
        : style === "indian"
          ? "carved jharokha bay windows"
          : ["hanok", "japanese", "chinese", "thai", "vietnamese", "filipino", "balinese", "victorian", "mediterranean"].includes(style)
          ? "covered front veranda (single storey)"
          : "raised front terrace (single storey)",
  };
  for (const f of a.features) {
    drivers.push({ input: "Must-have", value: f === "office" ? "home office" : f, effect: featureEffect[f], source: "questionnaire" });
  }

  const extras = new Set<DreamExtra>();
  const occupantEffect: Record<string, [string, DreamExtra[]]> = {
    kids: ["swing set and open play lawn", ["swing"]],
    pets: ["fenced back yard and a dog house", ["pets", "fence"]],
    elders: ["gentle ramp with handrails at the entrance", ["ramp"]],
    accessible: ["step-free ramp to the front door", ["ramp"]],
    guests: ["bigger patio with outdoor seating", ["bench"]],
  };
  for (const o of livesWith) {
    const [effect, add] = occupantEffect[o];
    add.forEach((x) => extras.add(x));
    drivers.push({ input: "Lives with", value: labelOf(OCCUPANTS, o)!, effect, source: "questionnaire" });
  }
  const priorityEffect: Record<string, [string, DreamExtra[]]> = {
    privacy: ["tall hedge and a fence around the yard", ["fence"]],
    views: ["more and bigger windows on the sides and back", []],
    gatherings: ["outdoor dining table under string lights", ["string-lights"]],
    sustainability: ["solar panels and a rain barrel", ["solar"]],
    "low-maintenance": ["gravel beds and hardy plants instead of lawn beds", []],
    "quiet-retreat": ["garden bench and a hammock", ["bench", "hammock"]],
  };
  for (const pr of priorities) {
    const [effect, add] = priorityEffect[pr];
    add.forEach((x) => extras.add(x));
    drivers.push({ input: "Matters most", value: labelOf(PRIORITIES, pr)!, effect, source: "questionnaire" });
  }
  if (a.dream?.trim()) {
    dreamExtras.forEach((x) => extras.add(x));
    drivers.push({
      input: "Your dream home notes",
      value: a.dream.trim().length > 40 ? `${a.dream.trim().slice(0, 40)}...` : a.dream.trim(),
      effect: dreamExtras.length
        ? `added ${dreamExtras.map((x) => DREAM_LABEL[x]).join(", ")}`
        : "saved with your answers, nothing in it we can model yet",
      source: "questionnaire",
    });
  }
  if (patio) extras.delete("bench");

  const hasDemo = !!(a.demographics.ethnicity || a.demographics.ethnicityOther || a.demographics.ageRange);
  if (hasDemo) {
    drivers.push({
      input: "Demographics (optional)",
      value: "Provided",
      effect: "Recorded only. Not used to choose any design feature.",
      source: "questionnaire",
    });
  }

  const shape = ROOF_SHAPE[style];
  // Follow the steepness of the roof in the drawing (about 0.84 rise over run is a typical drawn roof).
  const roofScale = drawing?.roofPitch ? Math.min(1.5, Math.max(0.65, drawing.roofPitch / 0.84)) : 1;
  if (drawing?.roofPitch) {
    drivers.push({
      input: "Roof pitch",
      value: roofScale > 1.1 ? "Steep" : roofScale < 0.9 ? "Shallow" : "Medium",
      effect:
        roof === "flat" || roof === "shed"
          ? `you drew a pointed roof, but the ${info.label} style uses a ${roof} roof`
          : `${info.label} roof made ${roofScale > 1.1 ? "steeper" : roofScale < 0.9 ? "lower" : "about as steep as usual"} to match your drawing`,
      source: "cv",
    });
  }
  const roofHeight = roofScale * (shape
    ? depth * shape.height
    : roof === "aframe"
      ? depth * 0.75
      : roof === "gable"
        ? depth * (style === "thai" ? 0.9 : style === "victorian" || style === "tudor" ? 0.55 : 0.42)
        : roof === "shed"
          ? 1.4
          : 0);

  return {
    style,
    era,
    roof,
    roofHeight,
    roofCurve: shape?.curve ?? 0,
    roofUpturn: shape?.upturn ?? 0,
    roofOverhang: shape?.overhang ?? 0.5,
    base: shape?.base ?? BASE_HEIGHT[style] ?? 0,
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
    drawn: drawing,
    sideWindows,
    bigSideWindows: priorities.includes("views"),
    lowMaintenance: priorities.includes("low-maintenance"),
    extras: [...extras],
    drivers,
  };
}

const SETTING_PREFS: Record<Setting, Style[]> = {
  forest: ["cabin", "japanese", "thai", "balinese", "indian", "tudor", "hanok", "modern"],
  beach: ["modern", "mediterranean", "filipino", "balinese", "indian", "minimalist", "japanese", "colonial"],
  city: ["minimalist", "modern", "victorian", "chinese", "vietnamese", "indian", "colonial"],
  suburb: ["colonial", "victorian", "modern", "hanok", "thai", "indian", "cabin"],
  countryside: ["hanok", "tudor", "cabin", "mediterranean", "vietnamese", "filipino", "indian", "chinese", "minimalist", "colonial"],
};

/** Lightly suggests a style within the chosen tradition from the setting (never from demographics). */
export function suggestStyle(a: Answers): Style | undefined {
  if (!a.setting) return undefined;
  const allowed = stylesFor(a.tradition);
  return SETTING_PREFS[a.setting].find((s) => allowed.includes(s)) ?? allowed[0];
}
