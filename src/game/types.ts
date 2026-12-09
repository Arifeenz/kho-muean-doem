export type DishType = "thai" | "pu" | "pupla";

export type RegionKey = "cen" | "isan" | "north" | "south" | "mix" | "en";

export type Mood = "calm" | "happy" | "annoy" | "angry";

/** What the player builds in the mortar, and what a customer orders. */
export interface Order {
  type: DishType;
  chili: number; // 0-5
  peanut: boolean;
}

export interface Build {
  type: DishType | null;
  chili: number;
  peanut: boolean;
}

/** Customer look: [skin, hair, shirt, hatStyle 0-4] */
export type Look = [string, string, string, number];

export interface Customer {
  id: string;
  name: string;
  region: RegionKey;
  /** BCP-47 language prefix used for the voice: "th" or "en" */
  lang: "th" | "en";
  /** What the customer says (shown only when the player pays to reveal it) */
  text: string;
  /** The correct answer. SECURITY: must move to the server before connecting to the chain. */
  order: Order;
  /** Optional recorded voice file in /public/audio, e.g. "isan-somboon-01.mp3" */
  audio?: string;
  rate: number;
  pitch: number;
  look: Look;
}

export interface RegionInfo {
  tag: string;
  annoy: string;
  ok: string;
  bad: string;
}

export type ServeResult =
  | { kind: "perfect"; earn: number; tip: number }
  | { kind: "minor"; earn: number; notes: string[] }
  | { kind: "wrong"; earn: 0; notes: string[] };
