import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { leaderboard, nickname, personalBest } from "@/game/leaderboard";
import { maximumDemo, normalize, rankOf, ruleset, type Score, type Settings } from "@/game/performance";
import { DEMO_PLAN } from "@/game/demo";
import "./scores.css";

const local = leaderboard();
function Badge({ score }: { score: number }) {
  const { grade, color } = rankOf(score);
  return <svg className="rank-badge" viewBox="0 0 48 42" role="img" aria-label={"ระดับ " + grade}>
    <g shapeRendering="crispEdges">
      <path fill="#873335" d="M12 22h24v9h4v9h-6v-3h-5v-3H19v3h-5v3H8v-9h4z"/>
      <path fill={color} d="M16 2h16v3h5v5h4v17h-4v4h-5v4H16v-4h-5v-4H7V10h4V5h5z"/>
      <path fill="#34263b" d="M17 6h14v3h4v4h2v11h-3v4h-4v3H18v-3h-4v-4h-3V13h2V9h4z"/>
      {grade.startsWith("S") && <path className="glints" fill="#ffdb52" d="M4 2h2v4h4v2H6v4H4V8H0V6h4zm38 21h2v3h4v2h-4v4h-2v-4h-4v-2h4z"/>}
    </g>
    <text x="24" y="24" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="bold" fill={color}>{grade}</text>
  </svg>;
}

function Count({ total }: { total: number }) {
  const [value, setValue] = useState(0);
  const [skip, setSkip] = useState(false);
  useLayoutEffect(() => {
    if (skip || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(total);
      return;
    }
    const start = performance.now();
    let id: number;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, now - start) / 520);
      setValue(Math.round(total * (1 - (1 - t) ** 3)));
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    // A background tab or busy renderer may delay the last animation frame.
    const deadline = setTimeout(() => {
      cancelAnimationFrame(id);
      setValue(total);
    }, 600);
    return () => { clearTimeout(deadline); cancelAnimationFrame(id); };
  }, [total, skip]);
  return <button className="score-total" aria-label={total + " จาก 1000 คะแนน กดข้ามการนับ"}
    onClick={() => setSkip(true)}>{skip ? total : value}<small> /1000</small></button>;
}

export function Standings({ settings, close }: { settings: Settings; close: () => void }) {
  const [board] = useState(() => local.board(ruleset(settings)));
  return <div className="over"><section className="card standings" role="dialog" aria-label="อันดับบนเครื่องนี้">
    <h1>อันดับบนเครื่องนี้</h1>
    <p>เดโม · {settings.interactive ? "โหมดลงมือตำ" : "โหมดเสิร์ฟ"} · {settings.rhythm ? "มีจังหวะทอง" : "ไม่มีจังหวะทอง"}</p>
    {!board ? <p>เปิดที่เก็บคะแนนไม่ได้ ยังเล่นเกมได้ตามปกติ</p> :
      !board.top.length ? <p>ยังไม่มีคะแนน ลองเป็นคนแรกไหม?</p> :
      <ol>{board.top.map((e, i) => <li key={e.runId}>
        <strong>{i+1}</strong><Badge score={e.score}/>
        <div><b>{e.name}</b><small>ถูกครั้งแรก {e.accuracy}% · Perfect {e.perfect} · ×{e.best}</small></div>
        <div><b>{e.score}</b><small>{new Date(e.completed).toLocaleDateString("th-TH", {day:"numeric",month:"short"})}</small></div>
      </li>)}</ol>}
    <button className="go" autoFocus onClick={close}>กลับ</button>
  </section></div>;
}

type Props = {
  score: Score; settings: Settings; completed: number; runId: string; money: number;
  special: boolean; children: ReactNode; play: () => void; bonus: () => void; exit: () => void;
};

export function Results({ score, settings, runId, completed, money, special, children, play, bonus, exit }: Props) {
  const version = ruleset(settings);
  const [board, setBoard] = useState(() => local.board(version));
  const [name, setName] = useState(board?.name ?? "");
  const [notice, setNotice] = useState("");
  const [show, setShow] = useState(false);
  const saved = board?.submitted.includes(runId);
  useEffect(() => {
    if (special && saved) local.markSpecial(version, runId);
  }, [special, saved, version, runId]);

  const total = normalize(score.raw, maximumDemo(settings));
  const rank = rankOf(total);
  const accuracy = Math.round(score.correct * 100 / DEMO_PLAN.length);
  function save() {
    if (!nickname(name)) {
      setNotice("ใช้ชื่อไทย อังกฤษ ตัวเลข หรือเว้นวรรค 1–16 ตัว");
      return;
    }
    const result = local.submit({ name, score: total, rank: rank.grade, best: score.best, accuracy,
      perfect: score.perfect, completed, ruleset: version, runId }, special);
    if (result === "saved" || result === "duplicate") {
      setBoard(local.board(version));
      setName(nickname(name));
      setNotice("บันทึกแล้ว · เก็บคะแนนสูงสุดต่อชื่อ");
    } else setNotice("บันทึกไม่ได้ ลองตรวจพื้นที่จัดเก็บบนเครื่อง");
  }
  if (show) return <Standings settings={settings} close={() => setShow(false)} />;
  return <div className="over"><section className="card score-card">
    <div className="score-left">
      <div className="score-hero"><Badge score={total}/><div><Count total={total}/><h1>{rank.title}</h1></div></div>
      <dl>{[
        ["ถูกครั้งแรก", accuracy + "% (" + score.correct + "/" + DEMO_PLAN.length + ")"],
        ["Best Combo", "×" + score.best], ["Perfect Cooking", score.perfect],
        ["ตำและคลุกเอง", score.manual], ["จำได้ครั้งแรก", score.memory], ["รายได้", "฿" + money],
      ].map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <small>ผ่านครบ {DEMO_PLAN.length} คิว · คิดคะแนนครั้งแรกเท่านั้น</small>
    </div>
    <div className="score-right">
      {children}
      {special && <strong className="special">จานพิเศษสำเร็จ · รู้ใจแม้เปลี่ยนสูตร!</strong>}
      <form onSubmit={e => { e.preventDefault(); save(); }}>
        <label htmlFor="player-name">ชื่อเล่น <span>สถิติสูงสุด {personalBest(board?.entries ?? [],name) ?? "—"}</span></label>
        <div><input id="player-name" aria-label="ชื่อเล่น" placeholder="ไม่เกิน 16 ตัว" value={name} disabled={saved}
          onChange={e => { setName(e.target.value); setNotice(""); }}/>
        <button className="submit-run" disabled={saved || !board}>{saved ? "บันทึกแล้ว" : "บันทึกคะแนน"}</button></div>
        <small role="status">{board ? notice || "ข้ามได้ · อันดับบนเครื่องนี้เท่านั้น" : "ไม่สามารถเก็บคะแนนบนเครื่องนี้ได้"}</small>
      </form>
    </div>
    <nav>
      <button onClick={() => setShow(true)}>ดูอันดับ</button>
      {!special && <button className="bonus" onClick={bonus}>ลองจานพิเศษ</button>}
      <button className="again" onClick={play}>เล่นอีกครั้ง</button>
      <button onClick={exit}>กลับหน้าหลัก</button>
    </nav>
  </section></div>;
}

export function DayScore({ day, runId, score }: { day: number; runId: string; score: Score }) {
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => { setBest(local.recordDay(day, runId, score)); }, [day, runId, score]);
  return <p>คะแนนวันนี้ {score.raw} · {best === null ? "บันทึกสถิติไม่ได้" : "สูงสุด " + best}</p>;
}
