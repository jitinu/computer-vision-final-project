export type Style = "modern" | "colonial" | "cabin" | "minimalist";
export type Setting = "beach" | "forest" | "city" | "suburb";
export type Household = "1" | "2" | "3-4" | "5+";
export type Lifestyle = "quiet" | "entertainer" | "outdoorsy" | "remote";
export type PaletteId = "warm" | "coastal" | "monochrome" | "bold";
export type MaterialChoice = "auto" | "wood" | "brick" | "stone" | "stucco";
export type Light = "cozy" | "balanced" | "bright";
export type Feature = "garage" | "garden" | "pool" | "office" | "balcony";

export interface Demographics {
  ethnicity?: string;
  ethnicityOther?: string;
  ageRange?: string;
}

export interface Answers {
  setting?: Setting;
  household?: Household;
  lifestyle?: Lifestyle;
  style?: Style;
  palette?: PaletteId;
  material?: MaterialChoice;
  floors?: 1 | 2 | 3;
  light?: Light;
  features: Feature[];
  demographics: Demographics;
}

export interface DetectionBox {
  label: string;
  confidence?: number;
  /** [x1, y1, x2, y2] in image pixels, or normalized 0-1 values. */
  box: [number, number, number, number];
}

export interface DetectionResult {
  is_house: boolean;
  windows: number;
  doors: number;
  boxes: DetectionBox[];
  /** Optional base64 (data URL or raw) annotated image rendered by the model server. */
  annotated_image?: string;
  source: "live" | "mock";
  note?: string;
}
