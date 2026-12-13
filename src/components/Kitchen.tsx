import type { Build } from "@/game/menus";
import type { Menu } from "@/game/types";

/** Renders the controls for any menu from its option definitions. */
export default function Kitchen({ menu, build, disabled, onChange }: {
  menu: Menu;
  build: Build;
  disabled: boolean;
  onChange: (key: string, value: string | number | boolean) => void;
}) {
  return (
    <div>
      {menu.options.map((o) => (
        <div className="row" key={o.key}>
          <span className="lbl">{o.label}</span>
          {o.kind === "one" &&
            o.choices.map((c) => (
              <button key={c.id} className="opt" aria-pressed={build[o.key] === c.id} disabled={disabled} onClick={() => onChange(o.key, c.id)}>
                {c.label}
              </button>
            ))}
          {o.kind === "count" && (
            <>
              <button className="step" aria-label={`ลด${o.label}`} disabled={disabled} onClick={() => onChange(o.key, Math.max(o.min, Number(build[o.key]) - 1))}>−</button>
              <button className="chilis" disabled={disabled} aria-label={`${o.label} ${build[o.key]} แตะเพื่อเพิ่ม`}
                onClick={() => onChange(o.key, Math.min(o.max, Number(build[o.key]) + 1))}>
                {o.icon === "chili" &&
                  Array.from({ length: o.max }, (_, i) => (
                    <svg key={i} viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                      <path d="M3 6 q9 -4 15 8 q-8 4 -15 -8z" fill={i < Number(build[o.key]) ? "#e5392b" : "#3a4a45"} />
                    </svg>
                  ))}
                <span className="num">{String(build[o.key])}</span>
              </button>
              <button className="step" aria-label={`เพิ่ม${o.label}`} disabled={disabled} onClick={() => onChange(o.key, Math.min(o.max, Number(build[o.key]) + 1))}>+</button>
            </>
          )}
          {o.kind === "toggle" && (
            <button className="opt" aria-pressed={Boolean(build[o.key])} disabled={disabled} onClick={() => onChange(o.key, !build[o.key])}>
              {build[o.key] ? o.on : o.off}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
