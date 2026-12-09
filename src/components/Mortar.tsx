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
        <>
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${30 + i * 9} ${58 + (i % 3) * 4} q6 -8 12 0`} stroke="#9edb5c" strokeWidth="3" fill="none" />
          ))}
          <circle cx="44" cy="64" r="5" fill="#e8553a" />
          <circle cx="96" cy="62" r="5" fill="#e8553a" />
        </>
      )}
      {crab && (
        <>
          <ellipse cx="70" cy="60" rx="10" ry="6" fill="#3b2a22" />
          <path d="M60 56 l-6 -5 M80 56 l6 -5" stroke="#3b2a22" strokeWidth="3" />
        </>
      )}
      {build.type === "pupla" && <ellipse cx="70" cy="70" rx="38" ry="6" fill="#7a5a2e" opacity=".55" />}
      {Array.from({ length: chili }, (_, i) => (
        <path key={"c" + i} d={`M${36 + i * 14} 50 q6 -3 9 4 q-3 4 -9 -4z`} fill="#e5392b" />
      ))}
      {build.peanut &&
        Array.from({ length: 6 }, (_, i) => (
          <ellipse key={"n" + i} cx={40 + i * 11} cy={66 - (i % 2) * 5} rx="3.5" ry="2.5" fill="#d7a35c" />
        ))}
      <rect x="100" y="6" width="12" height="52" rx="6" fill="#d9b382" transform="rotate(22 106 32)" />
    </svg>
  );
}
