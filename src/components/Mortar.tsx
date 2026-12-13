import type { Build } from "@/game/menus";

export default function Mortar({ build }: { build: Build }) {
  const crab = build.type === "pu" || build.type === "pupla";
  const chili = Number(build.chili ?? 0);
  return (
    <svg viewBox="0 0 140 110" role="img" aria-label="ครก">
      <ellipse cx="70" cy="102" rx="46" ry="6" fill="#000" opacity=".3" />
      <path d="M14 50 Q20 100 70 100 Q120 100 126 50Z" fill="#a8643a" />
      <path d="M14 50 Q20 100 70 100 Q50 92 40 56Z" fill="#8a4e2c" />
      <ellipse cx="70" cy="50" rx="56" ry="12" fill="#c27a4a" />
      <ellipse cx="70" cy="52" rx="46" ry="8" fill="#5a3320" />
      {build.type && (
        <g className="drop" key={String(build.type)}>
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${30 + i * 9} ${58 + (i % 3) * 4} q6 -8 12 0`} stroke="#9edb5c" strokeWidth="3" fill="none" />
          ))}
          <circle cx="44" cy="64" r="5" fill="#e8553a" />
          <circle cx="96" cy="62" r="5" fill="#e8553a" />
        </g>
      )}
      {crab && (
        <>
          <ellipse cx="70" cy="60" rx="10" ry="6" fill="#3b2a22" />
          <path d="M60 56 l-6 -5 M80 56 l6 -5" stroke="#3b2a22" strokeWidth="3" />
        </>
      )}
      {build.type === "pupla" && <ellipse cx="70" cy="70" rx="38" ry="6" fill="#7a5a2e" opacity=".55" />}
      {Array.from({ length: chili }, (_, i) => (
        <path className="drop" key={"c" + i} d={`M${34 + i * 15} 45 q10 -5 12 10 q-9 0 -12 -10z`} stroke="#962c25" fill="#ff4935" />
      ))}
      {build.peanut &&
        Array.from({ length: 6 }, (_, i) => (
          <ellipse className="drop" key={"n" + i} cx={40 + i * 11} cy={66 - (i % 2) * 5} rx="3.5" ry="2.5" fill="#d7a35c" />
        ))}
      <g className="pestle"><rect x="89" y="0" width="14" height="54" rx="6" fill="#d9b382" stroke="#7b452e" strokeWidth="2" transform="rotate(22 96 27)" /></g>
    </svg>
  );
}
