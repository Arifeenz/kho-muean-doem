import type { Reaction } from "@/game/feedback";

// Shared pixel overlay in the 48 × 54 portrait coordinate system.
export default function ReactionArt({ kind }: { kind?: Reaction }) {
  if (!kind) return null;
  const sparkle = "M4 0h2v3h3v2H6v3H4V5H1V3h3z";
  const heart = "M1 1h3v1h2V1h3v1h1v4H8v2H6v2H4V8H2V6H0V2h1z";
  if (kind === "too_spicy") return <g>
    <path fill="#ff3228" opacity=".56" d="M12 21h24v12h-4v4H16v-4h-4z"/>
    <path fill="#4a2330" d="M15 24h3v1h3v3h-6v-2h3v-1h-3zm18 0h-3v1h-3v3h6v-2h-3v-1h3z"/>
    <path className="tears" fill="#65e9ff" stroke="#327baf" strokeWidth=".5" d="M14 28h4v3h-2v5h-4v-4h2zm16 0h4v4h2v4h-4v-5h-2z"/>
    <path className="steam" fill="#fff4e4" stroke="#a85140" strokeWidth=".5" d="M4 16v-4H1V6h3V2h3v5H5v4h2v5zm37-2V9h3V6h-3V1h3v3h3v7h-3v3z"/>
  </g>;
  if (kind === "wrong_menu") return <g>
    <path fill="white" d="M15 23h7v7h-7zm11 0h7v7h-7z"/>
    <path fill="#342335" d="M17 25h3v4h-3zm11 0h3v4h-3z"/>
    <path className="wonder" fill="#ffdf58" stroke="#442330" d="M36 4h2V2h7v2h2v6h-3v2h-2v2h-4V9h3V7h2V6h-4v2h-3zm2 12h4v4h-4z"/>
  </g>;
  if (kind === "not_spicy_enough") return <path fill="#492938" d="M14 20v-2h2v-2h5v2h-4v2zm13 1h6v2h-6z"/>;
  if (kind === "missing_peanuts" || kind === "unwanted_peanuts") return <g>
    <path fill="#fff7d7" d="M16 24h5v5h-5zm11 0h5v5h-5z"/>
    <path fill="#352030" d="M17 27h3v3h-3zm11 0h3v3h-3z"/>
    <path fill={kind === "missing_peanuts" ? "#ffdf75" : "#ff7157"} stroke="#422033" strokeWidth=".6" d="M39 32h4v5h3v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h3z"/>
  </g>;
  return <g>
    <path fill="white" d="M16 24h2v2h-2zm12 0h2v2h-2z"/>
    <g className="glint" fill="#fff396" stroke="#c17420" strokeWidth=".5">
      <path transform="translate(0 30)" d={sparkle}/><path transform="translate(38 21)" d={sparkle}/>
    </g>
    {kind === "memory_success" && <>
      <path fill="#502239" d="M18 31h12v4h-3v2h-6v-2h-3z"/><path fill="white" d="M19 31h10v2H19z"/>
      <g className="float-hearts" fill="#ff415b" stroke="#fff1cb" strokeWidth=".8">
        <path transform="translate(1 9)" d={heart}/><path transform="translate(37 5)" d={heart}/>
      </g>
    </>}
  </g>;
}
