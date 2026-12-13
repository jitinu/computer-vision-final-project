export type Style =
  | "modern"
  | "minimalist"
  | "hanok"
  | "japanese"
  | "chinese"
  | "thai"
  | "vietnamese"
  | "filipino"
  | "balinese"
  | "indian"
  | "victorian"
  | "tudor"
  | "mediterranean"
  | "colonial"
  | "cabin";
export type Tradition = "contemporary" | "east-asian" | "southeast-asian" | "south-asian" | "european" | "american";
export type Era = "new" | "classic" | "historic";
export type Setting = "beach" | "forest" | "city" | "suburb" | "countryside";
export type Household = "1" | "2" | "3-4" | "5+";
export type Lifestyle = "quiet" | "entertainer" | "outdoorsy" | "remote";
export type PaletteId = "traditional" | "warm" | "coastal" | "monochrome" | "bold";
export type MaterialChoice = "auto" | "wood" | "brick" | "stone" | "stucco";
export type Light = "cozy" | "balanced" | "bright";
export type Feature = "garage" | "garden" | "pool" | "office" | "balcony";
export type Occupant = "kids" | "pets" | "elders" | "accessible" | "guests";
export type Priority = "privacy" | "views" | "gatherings" | "sustainability" | "low-maintenance" | "quiet-retreat";

export interface Demographics {
  ethnicity?: string;
  ethnicityOther?: string;
  ageRange?: string;
}

export interface Answers {
  setting?: Setting;
  household?: Household;
  lifestyle?: Lifestyle;
  tradition?: Tradition;
  /** Free-text culture or country the user typed (a design preference, not a demographic). */
  culture?: string;
  style?: Style;
  era?: Era;
  palette?: PaletteId;
  material?: MaterialChoice;
  floors?: 1 | 2 | 3;
  light?: Light;
  features: Feature[];
  /** Who else lives in or often visits the home. */
  livesWith?: Occupant[];
  /** Up to three things that matter most in the home. */
  priorities?: Priority[];
  /** Free text: anything else about the dream home. */
  dream?: string;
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
