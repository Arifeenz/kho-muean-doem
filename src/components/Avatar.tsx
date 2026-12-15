import ReactionArt from "./ReactionArt";
import type { Reaction } from "@/game/feedback";
import { Regular } from "./Regular";
import type { Look, Mood } from "@/game/types";

const MOUTH: Record<Mood, string> = {
  happy: "M38 66 Q50 76 62 66",
  calm: "M40 68 L60 68",
  annoy: "M40 70 Q50 64 60 70",
  angry: "M38 72 Q50 60 62 72",
};

export default function Avatar({ id, look, mood, size, reaction }: { reaction?: Reaction; id?: string; look: Look; mood: Mood; size?: number }) {
  if (id && ["isan-somboon", "south-man", "north-kamkaew", "mom"].includes(id)) {
    return <Regular reaction={reaction} id={id} mood={mood} size={size} />;
  }
  const [skin, hair, shirt, hat] = look;
  return (
    <svg data-reaction={reaction} viewBox="0 0 100 120" width={size} role="img" aria-label="ลูกค้า">
      <path d="M14 120 Q16 92 50 90 Q84 92 86 120Z" fill={shirt} />
      <rect x="42" y="78" width="16" height="16" fill={skin} />
      <ellipse cx="50" cy="52" rx="28" ry="31" fill={skin} />
      {hat !== 4 && <path d="M22 46 Q22 18 50 18 Q78 18 78 46 Q70 30 50 30 Q30 30 22 46Z" fill={hair} />}
      {hat === 0 && <path d="M24 40 Q26 12 50 12 Q74 12 76 40 Q70 28 50 28 Q30 28 24 40Z" fill={hair} />}
      {hat === 1 && (
        <>
          <ellipse cx="50" cy="26" rx="40" ry="8" fill="#d9b25c" />
          <path d="M30 26 Q50 0 70 26Z" fill="#e8c574" />
        </>
      )}
      {hat === 2 && <path d="M26 36 Q28 14 50 14 Q72 14 74 36 L80 38 L26 34Z" fill={shirt} />}
      {hat === 3 && (
        <>
          <path d="M28 34 Q30 14 50 14 Q70 14 72 34Z" fill="#fff" />
          <path d="M28 34 L72 34" stroke="#ddd" strokeWidth="3" />
        </>
      )}
      {hat === 4 && <path d="M18 92 Q18 18 50 16 Q82 18 82 92 Q72 52 50 50 Q28 52 18 92Z" fill={hair} />}
      <circle cx="39" cy="52" r="3.5" fill="#1d1b16" />
      <circle cx="61" cy="52" r="3.5" fill="#1d1b16" />
      {mood === "angry" && (
        <>
          <path d="M32 40 L44 45 M68 40 L56 45" stroke="#1d1b16" strokeWidth="3" />
          <circle cx="32" cy="60" r="6" fill="#e5392b" opacity=".5" />
          <circle cx="68" cy="60" r="6" fill="#e5392b" opacity=".5" />
        </>
      )}
      {mood === "annoy" && <path d="M33 42 L44 43 M67 42 L56 43" stroke="#1d1b16" strokeWidth="3" />}
      <path d={MOUTH[mood]} stroke="#1d1b16" strokeWidth="3" fill="none" strokeLinecap="round" />
      <g transform="translate(2 -3) scale(2)"><ReactionArt kind={reaction} /></g>
    </svg>
  );
}
