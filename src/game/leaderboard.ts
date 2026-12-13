import { DEMO_PLAN } from "./demo";
import { EMPTY_SCORE, rankOf, type Score } from "./performance";

export type Entry = {
  name: string; score: number; rank: string; best: number; accuracy: number;
  perfect: number; completed: number; ruleset: string; runId: string;
};
type Board = { entries: Entry[]; submitted: string[]; specials: string[] };
type StoragePort = Pick<Storage, "getItem" | "setItem">;
const prefix = "kmd.performance.v1.";
const nicknameKey = prefix + "nickname";
const dailyKey = prefix + "normal";

export function nickname(input: string) {
  const name = input.trim().normalize("NFC").replace(/ +/g, " ");
  if (!/^[A-Za-z0-9ก-ฮะ-ฺเ-๎๐-๙ ]+$/u.test(name) || !/[A-Za-z0-9ก-ฮ๐-๙]/u.test(name)) return "";
  const length = typeof Intl.Segmenter === "function"
    ? [...new Intl.Segmenter("th", { granularity: "grapheme" }).segment(name)].length
    : Array.from(name.replace(/\p{Mark}/gu, "")).length;
  return length <= 16 ? name : "";
}

function compare(a: Entry, b: Entry) {
  return b.score - a.score || b.accuracy - a.accuracy || b.perfect - a.perfect ||
    b.best - a.best || a.completed - b.completed;
}
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const integer = (n: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
function valid(e: Entry, version: string) {
  return e && typeof e.name === "string" && !!e.name && nickname(e.name) === e.name &&
    e.ruleset === version && typeof e.runId === "string" && !!e.runId &&
    integer(e.score, 1000) && rankOf(e.score).grade === e.rank && integer(e.completed, 8640000000000000) &&
    integer(e.accuracy, 100) && integer(e.perfect, DEMO_PLAN.length) && integer(e.best, DEMO_PLAN.length);
}

export function personalBest(entries: Entry[], name: string) {
  return entries.find(e => same(e.name, nickname(name)))?.score;
}

export function leaderboard(port?: StoragePort) {
  const storage = () => port ?? window.localStorage;
  function read(key: string) {
    const raw = storage().getItem(key);
    try { return raw && JSON.parse(raw); } catch { return null; }
  }
  function load(version: string): Board {
    const data = read(prefix + version);
    const ids = (x: unknown): x is string[] => Array.isArray(x) && x.every(id => typeof id === "string");
    if (!Array.isArray(data?.entries) || !ids(data.submitted) || !ids(data.specials))
      return { entries: [], submitted: [], specials: [] };
    const names = new Set<string>();
    const entries = data.entries.filter((e: Entry) => valid(e, version)).sort(compare)
      .filter((e: Entry) => {
        const key = e.name.toLowerCase();
        if (names.has(key)) return false;
        names.add(key);
        return true;
      });
    return { entries, submitted: data.submitted, specials: data.specials };
  }
  function daily() {
    const data = read(dailyKey);
    return Array.isArray(data) ? data.filter(d => d && typeof d.runId === "string" &&
      integer(d.day) && Object.keys(EMPTY_SCORE).every(k => integer(d[k]))) : [];
  }
  return {
    board(version: string) {
      try {
        const board = load(version);
        return { ...board, top: board.entries.slice(0, 10), name: nickname(storage().getItem(nicknameKey) ?? "") };
      } catch { return null; }
    },
    submit(entry: Entry, special = false) {
      try {
        const e = { ...entry, name: nickname(entry.name) };
        if (!valid(e, e.ruleset)) return "invalid";
        const data = load(e.ruleset);
        if (data.submitted.includes(e.runId) || data.entries.some(row => row.runId === e.runId)) return "duplicate";
        const old = data.entries.find(row => same(row.name, e.name));
        if (!old || compare(e, old) < 0) {
          data.entries = data.entries.filter(row => row !== old);
          data.entries.push(e);
        }
        data.submitted.push(e.runId);
        if (special) data.specials.push(e.runId);
        storage().setItem(prefix + e.ruleset, JSON.stringify(data));
        try { storage().setItem(nicknameKey, e.name); } catch { /* Score already saved. */ }
        return "saved";
      } catch { return "unavailable"; }
    },
    markSpecial(version: string, runId: string) {
      try {
        const data = load(version);
        if (data.submitted.includes(runId) && !data.specials.includes(runId)) {
          data.specials.push(runId);
          storage().setItem(prefix + version, JSON.stringify(data));
        }
      } catch { /* Achievement remains visible for this session. */ }
    },
    recordDay(day: number, runId: string, score: Score): number | null {
      try {
        const days = daily();
        if (!days.some(d => d.runId === runId)) {
          days.push({ ...score, day, runId });
          storage().setItem(dailyKey, JSON.stringify(days));
        }
        return days.reduce((best, d) => Math.max(best, d.raw), 0);
      } catch { return null; }
    },
  };
}
