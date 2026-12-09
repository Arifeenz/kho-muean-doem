import { LEVEL_AT } from "@/game/rules";

/** Bond meter: one heart per point up to "knows you". */
export default function Hearts({ points }: { points: number }) {
  const max = LEVEL_AT[3];
  return (
    <span className="hearts" aria-label={`ความสนิท ${Math.min(points, max)} จาก ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 20 18" width="14" height="13" aria-hidden="true">
          <path d="M10 17 L2 9 A4.6 4.6 0 0 1 10 3 A4.6 4.6 0 0 1 18 9 Z" fill={i < points ? "#e5392b" : "#cbbf9f"} />
        </svg>
      ))}
    </span>
  );
}
