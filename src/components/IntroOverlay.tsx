"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import { CUSTOMER_BY_ID, REGIONS } from "@/game/customers";
import { speakLines, stopSpeech } from "@/game/speech";

const LEAD = "isan-somboon";
// [start ms, Thai, English]. Total runs INTRO_MS, then the first demo queue starts.
const BEATS: [number, string, string][] = [
  [0, "วันแรกที่รับร้านต่อจากแม่", "Day one at Mom's stall"],
  [2500, "เอาคือเก่าเด้อ", "\"The usual, please.\""],
  [5000, "…แต่เรายังไม่รู้จักลุงเลย", "…but you've never met him."],
];
export const INTRO_MS = 8000;

/** 8-second pitch opening before demo queue 1. Click, tap, Esc, Space or Enter skips. */
export default function IntroOverlay({ muted, onDone }: { muted: boolean; onDone: () => void }) {
  const [beat, setBeat] = useState(0);
  const done = useRef(false);
  const finish = useRef(onDone);
  const end = useRef(() => {});
  useEffect(() => { finish.current = onDone; }, [onDone]);

  useEffect(() => {
    end.current = () => {
      if (done.current) return;
      done.current = true;
      stopSpeech();
      finish.current();
    };
    const c = CUSTOMER_BY_ID[LEAD];
    const timers = [
      setTimeout(() => {
        setBeat(1);
        if (!muted) speakLines(c, [{ key: "usual", text: REGIONS[c.region].usual }]);
      }, BEATS[1][0]),
      setTimeout(() => setBeat(2), BEATS[2][0]),
      setTimeout(() => end.current(), INTRO_MS),
    ];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") { e.preventDefault(); end.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", onKey);
      stopSpeech();
    };
  }, [muted]);

  const skip = () => end.current();
  const [, th, en] = BEATS[beat];

  return (
    <div className="intro" role="dialog" aria-label="ฉากเปิด" onClick={skip}>
      <button className="intro-skip" onClick={(e) => { e.stopPropagation(); skip(); }}>ข้าม ▶▶</button>
      <div className={`intro-guest ${beat > 0 ? "in" : ""}`}>
        {beat === 2 && <span className="intro-q" aria-hidden>?</span>}
        <Avatar id={LEAD} look={CUSTOMER_BY_ID[LEAD].look} mood={beat === 2 ? "annoy" : "happy"} size={150} />
      </div>
      <div key={beat} className={`intro-line ${beat === 1 ? "said" : ""}`}>
        <b>{th}</b>
        <small>{en}</small>
      </div>
    </div>
  );
}
