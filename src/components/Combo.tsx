import { comboLabel } from "@/game/feedback";

// Three-column, five-row digits. Keep the full text for assistive technology.
const digits = [
  "111101101101111", "010110010010111", "111001111100111", "111001111001111",
  "101101111001001", "111100111001111", "111100111101111", "111001010010010",
  "111101111101111", "111101111001111",
];

export default function Combo({ count }: { count: number }) {
  const label = comboLabel(count);
  return (
    <strong className={`combo${count >= 4 ? " master" : ""}`}>
      {count === 1 ? label : <>
        {label.slice(0, label.indexOf("×") + 1)}
        <span className="combo-digits">{count}</span>
        {Array.from(String(count), (digit, index) => (
          <svg key={index} viewBox="0 0 3 5" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges">
            {Array.from(digits[Number(digit)], (pixel, i) => pixel === "1"
              ? <rect key={i} x={i % 3} y={Math.floor(i / 3)} width="1" height="1" /> : null)}
          </svg>
        ))}
      </>}
    </strong>
  );
}
