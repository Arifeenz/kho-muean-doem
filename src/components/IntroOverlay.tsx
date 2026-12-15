"use client";

import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import { CUSTOMER_BY_ID, REGIONS } from "@/game/customers";
import { speakLines, stopSpeech } from "@/game/speech";

const LEAD = "isan-somboon";

export type IntroVariant = "pitch" | "story";
type Show = "text" | "note" | "guest" | "puzzled";
interface Beat { at: number; th: string; en: string; show: Show; speak?: boolean }

const MOM_NOTE = "ข้อมือแม่ต้องพักสักพัก ฝากร้านด้วยนะลูก\nลูกค้าแม่ไม่ต้องจดหรอก เดี๋ยวก็จำได้เอง\n— แม่น้อย";
const MOM_NOTE_EN = "My wrist needs a rest. Please look after the stall. No need to write the regulars down, you'll remember them.";

/** Pitch: 8s before demo queue 1. Story: ~15s before normal mode day 1. */
const SCRIPTS: Record<IntroVariant, { beats: Beat[]; total: number }> = {
  pitch: {
    total: 8000,
    beats: [
      { at: 0, show: "text", th: "แม่ตำส้มตำมา 30 ปีจนเจ็บข้อมือ\nเราเลยกลับบ้านมารับร้านต่อ", en: "Mom pounded som tam for 30 years until her wrist gave out. You came home to run her stall." },
      { at: 2800, show: "guest", speak: true, th: "เอาคือเก่าเด้อ", en: "\"The usual, please.\"" },
      { at: 5300, show: "puzzled", th: "…แต่เรายังไม่รู้จักลุงเลย", en: "…but you've never met him." },
    ],
  },
  story: {
    total: 15500,
    beats: [
      { at: 0, show: "text", th: "ท่าน้ำกำปง · เย็นวันจันทร์", en: "Kampong Pier · Monday evening" },
      { at: 2500, show: "text", th: "แม่ตำส้มตำริมน้ำมา 30 ปี จนข้อมือเจ็บ\nเราลาออกจากงานในเมือง กลับมารับร้านต่อ", en: "Mom ran this riverside stall for 30 years until her wrist gave out. You quit your city job to take over." },
      { at: 6000, show: "note", th: MOM_NOTE, en: MOM_NOTE_EN },
      { at: 10000, show: "guest", speak: true, th: "เอาคือเก่าเด้อ", en: "\"The usual, please.\"" },
      { at: 12500, show: "puzzled", th: "…\"คือเก่า\" คืออะไร? เรายังไม่รู้จักลุงเลย", en: "…\"the usual\"? You've never met him." },
    ],
  },
};

/** Opening scene. Click, tap, Esc, Space or Enter skips. */
export default function IntroOverlay({ variant = "pitch", muted, onDone }: { variant?: IntroVariant; muted: boolean; onDone: () => void }) {
  const { beats, total } = SCRIPTS[variant];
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
    const timers = beats.slice(1).map((b, i) => setTimeout(() => {
      setBeat(i + 1);
      if (b.speak && !muted) speakLines(c, [{ key: "usual", text: REGIONS[c.region].usual }]);
    }, b.at));
    timers.push(setTimeout(() => end.current(), total));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") { e.preventDefault(); end.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("keydown", onKey);
      stopSpeech();
    };
  }, [muted, beats, total]);

  const skip = () => end.current();
  const b = beats[beat];
  const guest = b.show === "guest" || b.show === "puzzled";

  return (
    <div className="intro" role="dialog" aria-label="ฉากเปิด" onClick={skip}>
      <button className="intro-skip" onClick={(e) => { e.stopPropagation(); skip(); }}>ข้าม ▶▶</button>
      {b.show === "note" ? (
        <div key={beat} className="intro-note">{b.th}</div>
      ) : (
        <div className={`intro-guest ${guest ? "in" : ""}`}>
          {b.show === "puzzled" && <span className="intro-q" aria-hidden>?</span>}
          <Avatar id={LEAD} look={CUSTOMER_BY_ID[LEAD].look} mood={b.show === "puzzled" ? "annoy" : "happy"} size={150} />
        </div>
      )}
      <div key={`l${beat}`} className={`intro-line ${b.speak ? "said" : ""}`}>
        {b.show !== "note" && <b>{b.th}</b>}
        <small>{b.en}</small>
      </div>
    </div>
  );
}
