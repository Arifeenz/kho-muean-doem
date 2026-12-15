/**
 * Generate customer voice lines with the ElevenLabs API, straight into public/audio/.
 *
 *   $env:ELEVENLABS_API_KEY="sk_..."            (PowerShell)
 *   npx tsx scripts/eleven-voices.ts isan-somboon=<voiceId> mom=<voiceId>
 *
 * Options:
 *   --dry             print the lines without calling the API
 *   --force           overwrite files that already exist
 *   --only=say,usual  generate only these line keys
 *   --model=eleven_v3 ElevenLabs model id (default eleven_v3, which speaks Thai)
 *
 * Afterwards set `voiced: true` for that customer (customers.ts, or MOM in story.ts).
 * The API key stays in your shell. Never commit it.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REGIONS } from "../src/game/customers";
import { customerOf, MOM } from "../src/game/story";
import type { Customer, LineKey } from "../src/game/types";

const KEYS: LineKey[] = ["say", "regular", "twist", "usual", "ok", "known", "bad", "annoy"];
const TAG: Record<LineKey, string> = {
  say: "[friendly]", regular: "[friendly]", twist: "[friendly]", usual: "[warmly]",
  ok: "[happy]", known: "[happy]", bad: "[disappointed]", annoy: "[annoyed]",
};

function text(c: Customer, key: LineKey): string {
  if (c.id === MOM.id && ["say", "regular", "twist", "usual"].includes(key)) return MOM.say;
  const r = REGIONS[c.region];
  switch (key) {
    case "say": return c.say;
    case "regular": return c.regularLine;
    case "twist": return c.twist.text;
    default: return r[key];
  }
}

const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const dry = !!flag("dry");
const force = !!flag("force");
const model = flag("model")?.split("=")[1] || "eleven_v3";
const only = flag("only")?.split("=")[1]?.split(",") as LineKey[] | undefined;
const keys = only?.length ? KEYS.filter((k) => only.includes(k)) : KEYS;
const pairs = args.filter((a) => !a.startsWith("--")).map((a) => a.split("="));

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!pairs.length) {
  console.error("Usage: npx tsx scripts/eleven-voices.ts <customerId>=<voiceId> [...] [--dry] [--force] [--only=say,usual]");
  process.exit(1);
}
if (!dry && !apiKey) {
  console.error("Set ELEVENLABS_API_KEY first (PowerShell: $env:ELEVENLABS_API_KEY=\"sk_...\")");
  process.exit(1);
}

const outDir = join(process.cwd(), "public", "audio");
mkdirSync(outDir, { recursive: true });

async function main() {
  for (const [id, voiceId] of pairs) {
    const c = customerOf(id);
    if (!c || !voiceId) { console.error(`skip ${id}: unknown customer id or missing voice id`); continue; }
    for (const key of keys) {
      const file = join(outDir, `${c.id}-${key}.mp3`);
      const line = text(c, key);
      const body = model === "eleven_v3" ? `${TAG[key]} ${line}` : line;
      if (existsSync(file) && !force) { console.log(`exists  ${c.id}-${key}.mp3 (use --force)`); continue; }
      if (dry) { console.log(`${c.id}-${key}.mp3  ←  ${body}`); continue; }
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": apiKey!, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text: body, model_id: model, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
      });
      if (!res.ok) { console.error(`FAIL ${c.id}-${key}: ${res.status} ${await res.text()}`); continue; }
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      console.log(`saved   ${c.id}-${key}.mp3`);
    }
  }
  console.log("\nDone. Set voiced: true for these customers, then listen in the game.");
}
main();
