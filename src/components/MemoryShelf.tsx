"use client";

import { useCallback, useEffect, useState } from "react";
import { BaseError, ContractFunctionRevertedError, createPublicClient, createWalletClient, custom, fallback, http, type Address, type EIP1193Provider, type Hex } from "viem";
import { kubWalletLink } from "@/game/walletconnect";
import { ALL_CARDS, CARD_TITLE, EXPLORER, MEMORY_ABI, MEMORY_CHAIN, MEMORY_CONTRACT, MOM_PAGE, REGULAR_CARDS } from "@/game/memory";

type Eth = EIP1193Provider;

// EIP-6963: prefer KUB Wallet (rdns com.kubwallet) over whatever sits on window.ethereum.
const announced: { rdns: string; provider: Eth }[] = [];
if (typeof window !== "undefined") {
  window.addEventListener("eip6963:announceProvider", (e) => {
    const d = (e as CustomEvent<{ info: { rdns: string }; provider: Eth }>).detail;
    if (d?.provider && !announced.some((a) => a.provider === d.provider)) announced.push({ rdns: d.info?.rdns ?? "", provider: d.provider });
  });
  window.dispatchEvent(new Event("eip6963:requestProvider"));
}
const getEth = (): Eth | undefined => {
  if (typeof window === "undefined") return undefined;
  return announced.find((a) => a.rdns === "com.kubwallet")?.provider
    ?? (window as unknown as { ethereum?: Eth }).ethereum
    ?? announced[0]?.provider;
};

// Public KUB RPCs ban fast pollers: poll slowly and fall back to the second endpoint.
const rpcs = MEMORY_CHAIN.id === 96 ? ["https://rpc.bitkubchain.io", "https://rpc.kubchain.io"] : [...MEMORY_CHAIN.rpcUrls.default.http];
const reader = createPublicClient({ chain: MEMORY_CHAIN, transport: fallback(rpcs.map((u) => http(u))), pollingInterval: 10_000 });

/** KUB Mainnet has no EIP-1559: send legacy transactions priced from the chain. */
const legacy = async () => ({ type: "legacy" as const, gasPrice: await reader.getGasPrice() });
let lastAccount: Address | null = null;
/** The wallet the player chose: KUB Wallet over WalletConnect, or an injected browser wallet. */
let active: { eth: Eth; via: "wc" | "injected" } | null = null;

function explain(e: unknown): string {
  if (e instanceof BaseError) {
    const revert = e.walk((x) => x instanceof ContractFunctionRevertedError);
    const name = revert instanceof ContractFunctionRevertedError ? revert.data?.errorName : undefined;
    if (name === "AlreadyClaimed") return "เก็บการ์ดใบนี้ไว้แล้ว";
    if (name === "MissingRegulars") return "ต้องมีการ์ดลูกค้าประจำครบ 3 ใบก่อน";
    if (name === "BadSignature") return "ลายเซ็นไม่ถูกต้อง ลองใหม่อีกครั้ง";
    if (/reject|denied|4001/i.test(e.shortMessage) || (e as { code?: number }).code === 4001) return "ยกเลิกใน wallet แล้ว";
    return e.shortMessage;
  }
  return e instanceof Error ? e.message : "เกิดข้อผิดพลาด";
}

/**
 * Memory cards on KUB Chain. Wallet is asked for only when the player taps a button,
 * so the game itself never needs one. `eligible` = regular cards the player has earned in-game.
 */
export default function MemoryShelf({ eligible }: { eligible: number[] }) {
  const [account, setAccount] = useState<Address | null>(lastAccount);
  const [owned, setOwned] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [tx, setTx] = useState<Hex | null>(null);
  const [pairing, setPairing] = useState<{ uri: string; qr: string } | null>(null);

  const refresh = useCallback(async (who: Address) => {
    if (!MEMORY_CONTRACT) return;
    const bal = await reader.readContract({
      address: MEMORY_CONTRACT, abi: MEMORY_ABI, functionName: "balanceOfBatch",
      args: [ALL_CARDS.map(() => who), ALL_CARDS.map(BigInt)],
    });
    setOwned(Object.fromEntries(ALL_CARDS.map((id, i) => [id, bal[i] > BigInt(0)])));
  }, []);

  useEffect(() => { if (account) refresh(account).catch(() => {}); }, [account, refresh]);

  if (!MEMORY_CONTRACT) {
    return <p className="small chain-note">การ์ดความทรงจำบน KUB Chain · เร็ว ๆ นี้</p>;
  }

  const wallet = () => {
    const eth = active?.eth ?? getEth();
    if (!eth) return null;
    return createWalletClient({ chain: MEMORY_CHAIN, transport: custom(eth) });
  };
  const ensureChain = async () => {
    if (active?.via !== "injected") return; // WalletConnect session is already on chain 96
    const w = wallet()!;
    try { await w.switchChain({ id: MEMORY_CHAIN.id }); }
    catch { await w.addChain({ chain: MEMORY_CHAIN }); await w.switchChain({ id: MEMORY_CHAIN.id }); }
  };
  const done = async (addr: Address) => {
    lastAccount = addr; setAccount(addr); setPairing(null);
    await refresh(addr);
    return addr;
  };

  const connectInjected = async () => {
    const eth = getEth();
    if (!eth) { setMsg("no-wallet"); return null; }
    setBusy("connect"); setMsg(null);
    try {
      active = { eth, via: "injected" };
      const [addr] = await wallet()!.requestAddresses();
      await ensureChain();
      return await done(addr);
    } catch (e) { active = null; setMsg(explain(e)); return null; }
    finally { setBusy(null); }
  };

  const connectKub = async () => {
    setBusy("connect"); setMsg(null);
    try {
      const [{ connectWalletConnect }, QR] = await Promise.all([import("@/game/walletconnect"), import("qrcode")]);
      const { provider, address } = await connectWalletConnect(
        async (uri) => setPairing({ uri, qr: await QR.toDataURL(uri, { margin: 1, width: 220 }) }),
        () => { active = null; lastAccount = null; setAccount(null); },
      );
      active = { eth: provider, via: "wc" };
      return await done(address);
    } catch (e) { setPairing(null); setMsg(explain(e)); return null; }
    finally { setBusy(null); }
  };

  const cancelPairing = async () => {
    const { resetWalletConnect } = await import("@/game/walletconnect");
    await resetWalletConnect();
    setPairing(null); setBusy(null);
  };

  const connect = () => (account ? Promise.resolve(account) : getEth() ? connectInjected() : connectKub());

  const send = async (label: string, run: (who: Address) => Promise<Hex>) => {
    const who = account ?? (await connect());
    if (!who) return;
    setBusy(label); setMsg(null); setTx(null);
    try {
      const hash = await run(who);
      setTx(hash); setMsg("กำลังบันทึกลง KUB Chain…");
      await reader.waitForTransactionReceipt({ hash });
      setMsg("เก็บความทรงจำบน KUB Chain แล้ว");
      await refresh(who);
    } catch (e) { setMsg(explain(e)); }
    finally { setBusy(null); }
  };

  const claim = (id: number) => send(`c${id}`, async (who) => {
    const res = await fetch("/api/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ player: who, tokenId: id }) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "ขอลายเซ็นไม่สำเร็จ");
    await ensureChain().catch(() => {});
    return wallet()!.writeContract({ account: who, chain: MEMORY_CHAIN, address: MEMORY_CONTRACT!, abi: MEMORY_ABI, functionName: "claim", args: [BigInt(id), data.signature as Hex], ...(await legacy()) });
  });

  const claimMom = () => send("mom", async (who) => {
    await ensureChain().catch(() => {});
    return wallet()!.writeContract({ account: who, chain: MEMORY_CHAIN, address: MEMORY_CONTRACT!, abi: MEMORY_ABI, functionName: "claimMomPage", args: [], ...(await legacy()) });
  });

  const hasAllRegulars = REGULAR_CARDS.every((id) => owned[id]);
  const dappLink = typeof window === "undefined" ? "" : `https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`;

  return (
    <div className="shelf" onClick={(e) => e.stopPropagation()}>
      <div className="shelf-head">
        <b>การ์ดความทรงจำบน KUB Chain</b>
        {account
          ? <span className="small">{account.slice(0, 6)}…{account.slice(-4)}{active?.via === "wc" ? " · KUB Wallet" : ""}</span>
          : <span className="shelf-connect">
              <button className="go" disabled={!!busy} onClick={connectKub}>{busy === "connect" && !getEth() ? "กำลังเชื่อม…" : "เชื่อม KUB Wallet"}</button>
              {getEth() && <button className="ghost" disabled={!!busy} onClick={connectInjected}>wallet ในเบราว์เซอร์</button>}
            </span>}
      </div>
      {pairing && (
        <div className="pairing">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pairing.qr} alt="QR สำหรับเชื่อม KUB Wallet" width={180} height={180} />
          <div>
            <b>สแกนด้วยแอป KUB Wallet</b>
            <p className="small">หรือถ้าเปิดเกมบนมือถือเครื่องเดียวกับแอป กดปุ่มนี้</p>
            <a className="go" href={kubWalletLink(pairing.uri)}>เปิดแอป KUB Wallet</a>
            <button className="ghost" onClick={cancelPairing}>ยกเลิก</button>
          </div>
        </div>
      )}
      <div className="shelf-cards">
        {ALL_CARDS.map((id) => {
          const have = owned[id];
          const can = id === MOM_PAGE ? hasAllRegulars : eligible.includes(id);
          return (
            <div key={id} className={`shelf-card ${have ? "have" : can ? "can" : "locked"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/nft/${id}.svg`} alt={CARD_TITLE[id]} width={72} height={101} />
              <small>{CARD_TITLE[id]}</small>
              {have ? <span className="tag">✓ บน chain</span>
                : can ? <button className="go" disabled={!!busy} onClick={() => (id === MOM_PAGE ? claimMom() : claim(id))}>
                    {busy === (id === MOM_PAGE ? "mom" : `c${id}`) ? "รอ wallet…" : "เก็บบน KUB"}
                  </button>
                : <span className="tag">{id === MOM_PAGE ? "ต้องมีครบ 3 ใบ" : "ยังจำไม่ได้"}</span>}
            </div>
          );
        })}
      </div>
      {msg === "no-wallet" ? (
        <p className="small">ไม่พบ wallet ในเบราว์เซอร์นี้ เล่นเกมต่อได้ตามปกติ ถ้าจะเก็บการ์ด เปิดเกมในเบราว์เซอร์ของแอป KUB Wallet หรือ <a href={dappLink}>MetaMask</a></p>
      ) : msg && <p className="small">{msg}</p>}
      {tx && <p className="small"><a href={`${EXPLORER}/tx/${tx}`} target="_blank" rel="noreferrer">ดูธุรกรรมบน KUB Scan ↗</a></p>}
    </div>
  );
}
