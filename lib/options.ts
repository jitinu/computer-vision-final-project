import type {
  Feature,
  Household,
  Light,
  Lifestyle,
  MaterialChoice,
  PaletteId,
  Setting,
  Style,
} from "./types";

export interface Option<T extends string | number> {
  value: T;
  label: string;
  description: string;
}

export const SETTINGS: Option<Setting>[] = [
  { value: "beach", label: "Beach", description: "Sand, sea breeze and open views" },
  { value: "forest", label: "Forest", description: "Tall pines and quiet trails" },
  { value: "city", label: "City", description: "Close to everything, compact lot" },
  { value: "suburb", label: "Suburb", description: "Green lawns and friendly streets" },
];

export const HOUSEHOLDS: Option<Household>[] = [
  { value: "1", label: "Just me", description: "Compact footprint" },
  { value: "2", label: "Two people", description: "Room to breathe" },
  { value: "3-4", label: "3 to 4 people", description: "Family sized" },
  { value: "5+", label: "5 or more", description: "Large, generous footprint" },
];

export const LIFESTYLES: Option<Lifestyle>[] = [
  { value: "quiet", label: "Quiet and private", description: "Calm retreat away from the street" },
  { value: "entertainer", label: "Entertainer", description: "Friends over often, outdoor dining" },
  { value: "outdoorsy", label: "Outdoorsy", description: "Evenings outside by the fire" },
  { value: "remote", label: "Works from home", description: "Needs a dedicated workspace" },
];

export const STYLES: Option<Style>[] = [
  { value: "modern", label: "Modern", description: "Flat roof, large glass, clean lines" },
  { value: "colonial", label: "Colonial", description: "Symmetric, gabled, shuttered windows" },
  { value: "cabin", label: "Cabin", description: "Steep roof, log walls, stone chimney" },
  { value: "minimalist", label: "Minimalist", description: "Simple volume, single sloped roof" },
];

export const PALETTES: (Option<PaletteId> & { swatch: string[] })[] = [
  { value: "warm", label: "Warm earth", description: "Sand, terracotta, walnut", swatch: ["#d9c3a5", "#7a3b2e", "#c8763d", "#5b3a29"] },
  { value: "coastal", label: "Cool coastal", description: "White, slate blue, sea glass", swatch: ["#e8eef2", "#3d5a73", "#8fb8c9", "#2f6f8f"] },
  { value: "monochrome", label: "Monochrome", description: "Whites, greys and black", swatch: ["#e5e5e5", "#2b2b2b", "#9a9a9a", "#111111"] },
  { value: "bold", label: "Bold", description: "Saffron, teal and coral", swatch: ["#f2c14e", "#264653", "#2a9d8f", "#e76f51"] },
];

export const MATERIALS: Option<MaterialChoice>[] = [
  { value: "auto", label: "Match my style", description: "Let the style decide" },
  { value: "wood", label: "Wood", description: "Siding or logs" },
  { value: "brick", label: "Brick", description: "Classic and durable" },
  { value: "stone", label: "Stone", description: "Rustic and solid" },
  { value: "stucco", label: "Stucco / concrete", description: "Smooth, seamless walls" },
];

export const FLOORS: Option<"1" | "2" | "3">[] = [
  { value: "1", label: "One floor", description: "Everything on one level" },
  { value: "2", label: "Two floors", description: "Bedrooms upstairs" },
  { value: "3", label: "Three floors", description: "Tall and vertical" },
];

export const LIGHTS: Option<Light>[] = [
  { value: "cozy", label: "Cozy", description: "Fewer, smaller windows" },
  { value: "balanced", label: "Balanced", description: "A comfortable mix" },
  { value: "bright", label: "Bright", description: "As much daylight as possible" },
];

export const FEATURES: Option<Feature>[] = [
  { value: "garage", label: "Garage", description: "Attached single garage" },
  { value: "garden", label: "Garden", description: "Hedges, flower beds, trees" },
  { value: "pool", label: "Pool", description: "Backyard swimming pool" },
  { value: "office", label: "Home office", description: "Separate studio in the yard" },
  { value: "balcony", label: "Balcony", description: "Upper floor outdoor space" },
];

export const ETHNICITIES = [
  "Prefer not to say",
  "American Indian or Alaska Native",
  "Asian",
  "Black or African American",
  "Hispanic or Latino",
  "Middle Eastern or North African",
  "Native Hawaiian or Pacific Islander",
  "White",
  "Multiracial",
  "Other (self-describe)",
];

export const AGE_RANGES = ["Prefer not to say", "Under 18", "18-24", "25-34", "35-44", "45-54", "55-64", "65+"];

export function labelOf<T extends string | number>(opts: Option<T>[], v: T | undefined) {
  return opts.find((o) => o.value === v)?.label;
}
