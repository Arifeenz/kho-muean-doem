import ReactionArt from "./ReactionArt";
import type { Reaction } from "@/game/feedback";
import type { Mood } from "@/game/types";

export function Regular({ id, mood, size, reaction }: { reaction?: Reaction; id: string; mood: Mood; size?: number }) {
  const uncle = id === "isan-somboon";
  const mom = id === "mom";
  const aunt = id === "north-kamkaew" || mom;
  const happy = mood === "happy";
  const unsure = mood === "annoy" || mood === "angry";
  const ink = "#402737";
  return <svg data-reaction={reaction} viewBox="0 0 48 54" width={size} shapeRendering="crispEdges" className={uncle ? "uncle" : mom ? "mom" : aunt ? "aunt" : "man"} role="img" aria-label="ลูกค้า">
    <g className={unsure ? "puzzled" : happy ? "pleased" : ""}>
      <path fill={ink} d="M6 54V43h4v-4h7v-5h14v5h7v4h4v11z"/>
      <path fill={uncle ? "#329478" : mom ? "#d9822b" : aunt ? "#b35587" : "#379ed0"} d="M8 54v-9h4v-4h24v4h4v9z"/>
      <path fill="#fff1bd" d="M17 40h14v3h-3v3h-8v-3h-3z"/>
      {uncle ? <g><path fill="#bc3942" d="M11 41h7v13h-7z"/><path fill="#ffc369" d="M11 44h7v2h-7zm0 6h7v2h-7zm3-9h1v13h-1z"/></g>
        : <path fill="#ffe7a1" d="M23 47h2v2h-2zm0 4h2v2h-2z"/>}
      <path fill={ink} d="M10 12h28v9h4v10h-4v4h-4v4H14v-4h-4v-4H6V21h4z"/>
      <path fill={reaction === "too_spicy" ? "#ff684b" : aunt ? "#ffc090" : uncle ? "#ee9c63" : "#cf784e"} d="M12 15h24v8h4v6h-4v5h-4v3H16v-3h-4v-5H8v-6h4z"/>
      <path fill="#ffd19b" d="M14 19h19v2H14z"/>
      {uncle ? <>
        <path fill="#ddd1ba" d="M10 18h4v7h-4zm24 0h4v7h-4zM19 29h10v2H19z"/>
        <path fill={ink} d="M3 16h6v-4h4V7h4V4h14v3h4v5h4v4h6v5H3z"/>
        <path fill="#efaa38" d="M5 17h6v-4h4V8h4V6h10v2h4v5h4v4h6v2H5z"/>
        <path fill="#ffe192" d="M6 17h36v1H6zM19 7h8v2h-8zm-3 3h4v3h-4z"/>
        <path fill="#ad4930" d="M13 14h22v2H13z"/>
      </> : aunt ? <>
        <path fill={ink} d="M9 24V13h5V9h4V4h3V2h8v3h3v5h4v3h3v11h-5v-4h-5v-3h-8v3h-7v4z"/>
        <path fill={mom ? "#6b4a5a" : "#96758a"} d="M12 16h4v-4h9v2h-7v3h-6zm9-11h6v2h-6z"/>
        {mom ? <path fill="#e8553a" d="M33 8h6v3h-6z"/> : <>
          <path fill="#ff83a1" d="M33 7h5v3h3v5h-3v3h-5v-3h-3v-5h3z"/><path fill="#ffdf60" d="M34 11h3v3h-3z"/>
          <path fill="none" stroke={ink} d="M13 23h9v7h-9zm13 0h9v7h-9zm-4 2h4"/>
        </>}
      </> : <>
        <path fill={ink} d="M9 24V11h4V8h22v3h4v13h-5v-6H14v6zm4 7h3v3h16v-3h3v5h-4v4H17v-4h-4z"/>
        <path fill="#fff4db" d="M11 16v-4h4v-2h18v2h4v4z"/><path fill="#a5d4e1" d="M12 14h24v1H12z"/>
      </>}
      <path fill="#e97660" d="M12 30h5v2h-5zm19 0h5v2h-5z"/>
      <path fill={ink} d={happy ? "M15 27v-2h2v-1h2v1h2v2h-2v-1h-2v1zm12 0v-2h2v-1h2v1h2v2h-2v-1h-2v1z" : "M17 25h3v4h-3zm11 0h3v4h-3z"}/>
      {unsure && <path fill={ink} d="M15 21h6v2h-6zm13 1h5v2h-5z"/>}
      <path className="lip" fill={ink} d={happy ? "M19 31h10v3h-2v2h-6v-2h-2z" : unsure ? "M22 31h4v3h-4z" : "M21 32h6v1h-6z"}/>
      {happy && <path fill="#fff4da" d="M20 31h8v2h-8z"/>}
    </g>
    {mom && <g className="wrist">
      <path fill={ink} d="M31 41h12v13H31z"/>
      <path fill="#ee9c63" d="M33 43h8v4h-8z"/>
      <path fill="#fffdf6" d="M32 47h10v6H32z"/><path fill="#d9cfc0" d="M32 49h10v1H32zm0 2h10v1H32z"/>
    </g>}
    <ReactionArt kind={reaction} />
  </svg>;
}
