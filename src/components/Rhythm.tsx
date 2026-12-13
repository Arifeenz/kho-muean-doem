import type { RefObject } from "react";

export const SHOW_RHYTHM = true;

export function inGold(bar: HTMLDivElement | null) {
  if (!bar || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const marker = bar.querySelector("i")!.getBoundingClientRect();
  const zone = bar.querySelector("b")!.getBoundingClientRect();
  const x = marker.left + marker.width / 2;
  return zone.width > 0 && x >= zone.left && x <= zone.right;
}

export default function Rhythm({ bar }: { bar: RefObject<HTMLDivElement | null> }) {
  return <div className="rhythm" ref={bar} title="จับจังหวะตอนแถบสีทองเพื่อรับคำชมพิเศษ ไม่มีผลต่อคะแนน">
    <b /><i />
  </div>;
}
