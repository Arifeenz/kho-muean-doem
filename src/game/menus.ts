import type { Menu } from "./types";

/** What the player has put in the mortar so far (null = not chosen yet). */
export type Build = Record<string, string | number | boolean | null>;

/**
 * Dishes. To add a regional shop (ข้าวซอย, ข้าวยำ, ตามสั่ง...) add a Menu here and
 * customers whose `menu` points at it. The kitchen UI and grading read these options.
 */
export const MENUS: Record<string, Menu> = {
  somtum: {
    id: "somtum",
    shop: "ร้านส้มตำ",
    options: [
      { key: "type", label: "เมนู", kind: "one", choices: [
        { id: "thai", label: "ตำไทย" },
        { id: "pu", label: "ตำปู" },
        { id: "pupla", label: "ตำปูปลาร้า" },
      ] },
      { key: "chili", label: "พริก", kind: "count", min: 0, max: 5, icon: "chili" },
      { key: "peanut", label: "ถั่ว", kind: "toggle", on: "ใส่ถั่ว", off: "ไม่ใส่ถั่ว" },
    ],
    price: { base: 50, add: { type: { pu: 10, pupla: 10 } } },
  },
};

/** Empty build for a menu: "one" options start unchosen (null), counts at min, toggles off. */
export function emptyBuild(menu: Menu): Build {
  const b: Build = {};
  for (const o of menu.options) b[o.key] = o.kind === "one" ? null : o.kind === "count" ? o.min : false;
  return b;
}
