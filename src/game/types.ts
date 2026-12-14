export type RegionKey = "cen" | "isan" | "north" | "south" | "mix" | "en";

export type Mood = "calm" | "happy" | "annoy" | "angry";

/** An order or a player's build: option key -> value. e.g. { type: "pu", chili: 3, peanut: false } */
export type Order = Record<string, string | number | boolean>;

/** One thing the player must get right for a dish. Adding a dish = adding data, not code. */
export type OptionDef =
  | { key: string; label: string; kind: "one"; choices: { id: string; label: string }[] }
  | { key: string; label: string; kind: "count"; min: number; max: number; icon?: "chili" }
  | { key: string; label: string; kind: "toggle"; on: string; off: string };

export interface Menu {
  id: string;
  shop: string; // e.g. "ร้านส้มตำ"
  options: OptionDef[];
  price: { base: number; add?: Record<string, Record<string, number>> };
}

/** Customer look: [skin, hair, shirt, hatStyle 0-4] */
export type Look = [string, string, string, number];

export type LineKey = "say" | "regular" | "twist" | "usual" | "ok" | "known" | "bad" | "annoy";

export interface Customer {
  id: string;
  name: string;
  region: RegionKey;
  menu: string; // Menu id
  /** BCP-47 language prefix for the synthetic voice: "th" or "en" */
  lang: "th" | "en";
  /** Favourite order. SECURITY: must move to the server before connecting to the chain. */
  usual: Order;
  /** Level 1 (new): full order line that states the usual order */
  say: string;
  /** Level 2 (regular): shorter line, only partly states the order */
  regularLine: string;
  /** Sometimes (level 2-3): "the usual, but ..." */
  twist: { text: string; change: Order };
  /** true for a complete set or an allowlist of verified recordings. */
  voiced?: boolean | readonly LineKey[];
  rate: number;
  pitch: number;
  look: Look;
  /** Optional backstory for the memory card. Never put `usual` here: card text is public. */
  story?: CustomerStory;
  /** Optional English subtitles, keyed like the recorded lines. */
  en?: Partial<Record<LineKey, string>>;
}

export interface CustomerStory {
  job: string;
  cardTitle: string;
  memory: string;
  souvenir: string;
  enTitle: string;
  enMemory: string;
}

export interface RegionInfo {
  tag: string;
  usual: string; // how this region says "the usual" (level 3)
  known: string; // said once, when the customer first reaches level 3
  annoy: string;
  ok: string;
  bad: string;
}

export type Level = 1 | 2 | 3; // 1 new, 2 regular, 3 knows-you (ขอเหมือนเดิม)

export interface Bond {
  points: number;
  visits: number;
  learned: boolean; // player has served the usual perfectly at least once (shows in notebook)
  majorStreak: 0 | 1;
  everKnown: boolean;
  seenUsual: boolean;
  memorySuccess: boolean;
}

export type ServeResult =
  | { kind: "perfect"; earn: number; tip: number }
  | { kind: "minor"; earn: number; notes: string[] }
  | { kind: "wrong"; earn: 0; notes: string[] };
