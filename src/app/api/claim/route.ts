import { NextResponse } from "next/server";
import { isAddress, type Address, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { MEMORY_CHAIN, MEMORY_CONTRACT, claimHash, isRegularCard } from "@/game/memory";

export const runtime = "nodejs";

/**
 * Signs a memory-card claim for one regular. The game calls this only after the player
 * reaches the "known" bond. The private key lives in the Vercel env var CLAIM_SIGNER_KEY.
 * Note: bond progress lives in the browser, so this is a gate, not full anti-cheat.
 */
export async function POST(req: Request) {
  const key = process.env.CLAIM_SIGNER_KEY;
  if (!MEMORY_CONTRACT || !key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า contract หรือ signer" }, { status: 503 });
  }
  let body: { player?: unknown; tokenId?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }
  const player = typeof body.player === "string" ? body.player : "";
  const tokenId = Number(body.tokenId);
  if (!isAddress(player)) return NextResponse.json({ error: "wallet ไม่ถูกต้อง" }, { status: 400 });
  if (!isRegularCard(tokenId)) return NextResponse.json({ error: "ไม่มีการ์ดใบนี้" }, { status: 400 });

  const signer = privateKeyToAccount(key as Hex);
  const hash = claimHash(MEMORY_CONTRACT, MEMORY_CHAIN.id, player as Address, tokenId);
  const signature = await signer.signMessage({ message: { raw: hash } });
  return NextResponse.json({ signature });
}
