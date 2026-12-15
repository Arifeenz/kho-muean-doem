"use client";

import { useState } from "react";
import Link from "next/link";
import River from "./River";
import { Buffer } from "buffer";
import { createPublicClient, createWalletClient, custom, fallback, http, isAddress, type Address, type EIP1193Provider, type Hex } from "viem";
import { ALL_CARDS, CARD_TITLE, EXPLORER, MEMORY_ABI, MEMORY_CHAIN, MEMORY_CONTRACT } from "@/game/memory";

const FALLBACK_CONTRACT: Address = "0xD48aB343AB847BfD7A243Ceed5C80C357cCEa865";
const CONTRACT = MEMORY_CONTRACT ?? FALLBACK_CONTRACT;
const GOLD_CONTRACT: Address = "0xBF919a517167c24ad9f1D214503D4d212a1F15a8";
const USDT_CONTRACT: Address = "0x21CdC3706B8C7B1836Df0E533Dd884069521350B";
const GOLD_PRICE = BigInt(10_000); // 0.01 USDT (6 decimals)
const MEMO_PROGRAM_STR = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

const ERC20_APPROVE_ABI = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

const GOLD_ABI = [
  { type: "function", name: "mintGold", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { type: "function", name: "goldClaimed", stateMutability: "view", inputs: [{ name: "player", type: "address" }, { name: "id", type: "uint256" }], outputs: [{ type: "bool" }] },
] as const;

const KUB_RPCS = MEMORY_CHAIN.id === 96 ? ["https://rpc.bitkubchain.io", "https://rpc.kubchain.io"] : [...MEMORY_CHAIN.rpcUrls.default.http];
const kubReader = createPublicClient({
  chain: MEMORY_CHAIN,
  transport: fallback(KUB_RPCS.map((u) => http(u))),
});

type PhantomProvider = {
  isPhantom?: boolean;
  publicKey?: { toString(): string };
  connect: () => Promise<{ publicKey: { toString(): string } }>;
  signTransaction: <T extends { serialize: () => Uint8Array }>(tx: T) => Promise<T>;
  signAndSendTransaction: (tx: unknown) => Promise<{ signature: string }>;
};

const getPhantom = (): PhantomProvider | undefined => {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { phantom?: { solana?: PhantomProvider } }).phantom?.solana;
};

type Cluster = "mainnet-beta" | "devnet";

export default function SolanaPassport() {
  const [kubAddr, setKubAddr] = useState("");
  const [cards, setCards] = useState<number[] | null>(null);
  const [loadingKub, setLoadingKub] = useState(false);

  const [cluster, setCluster] = useState<Cluster>(process.env.NEXT_PUBLIC_SOLANA_RPC ? "mainnet-beta" : "devnet");
  const [solAddr, setSolAddr] = useState<string | null>(null);
  const [txSig, setTxSig] = useState<string | null>(null);
  const [memoSent, setMemoSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [goldBusy, setGoldBusy] = useState<number | null>(null);
  const [goldTx, setGoldTx] = useState<Hex | null>(null);
  const [error, setError] = useState<string | null>(null);

  const readKubCards = async (addr: string) => {
    setError(null);
    if (!isAddress(addr)) {
      setError("กรุณากรอกที่อยู่ KUB (0x...) ให้ถูกต้อง");
      return;
    }
    setLoadingKub(true);
    try {
      const balances = await kubReader.readContract({
        address: CONTRACT,
        abi: MEMORY_ABI,
        functionName: "balanceOfBatch",
        args: [ALL_CARDS.map(() => addr as Address), ALL_CARDS.map(BigInt)],
      });
      const owned = ALL_CARDS.filter((_, i) => balances[i] > BigInt(0));
      setCards(owned);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อ่านข้อมูลการ์ดจาก KUB Mainnet ไม่สำเร็จ");
    } finally {
      setLoadingKub(false);
    }
  };

  const connectKub = async () => {
    setError(null);
    const eth = (window as unknown as { ethereum?: { request: (args: { method: string }) => Promise<string[]> } }).ethereum;
    if (!eth) {
      setError("ไม่พบ Wallet บนเบราว์เซอร์ (กรอก 0x address ด้านล่างได้โดยตรง)");
      return;
    }
    try {
      const [addr] = await eth.request({ method: "eth_requestAccounts" });
      if (addr) {
        setKubAddr(addr);
        await readKubCards(addr);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "เชื่อมต่อ KUB wallet ไม่สำเร็จ");
    }
  };

  const connectPhantom = async () => {
    setError(null);
    const phantom = getPhantom();
    if (!phantom) {
      setError("กรุณาติดตั้ง Phantom Wallet ก่อนใช้งาน");
      return;
    }
    try {
      const res = await phantom.connect();
      setSolAddr(res.publicKey.toString());
    } catch (e) {
      setError(e instanceof Error ? e.message : "เชื่อมต่อ Phantom ไม่สำเร็จ");
    }
  };

  const stampSolana = async () => {
    setError(null);
    const phantom = getPhantom();
    if (!phantom || !solAddr) {
      setError("กรุณาเชื่อมต่อ Phantom ก่อน");
      return;
    }
    if (!isAddress(kubAddr)) {
      setError("กรุณากรอกและตรวจสอบ KUB address (0x...) ก่อน");
      return;
    }
    const rpc =
      cluster === "devnet"
        ? "https://api.devnet.solana.com"
        : process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.mainnet-beta.solana.com";

    setBusy(true);
    try {
      (globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
      const { Connection, PublicKey, TransactionInstruction, TransactionMessage, VersionedTransaction } = await import("@solana/web3.js");
      const connection = new Connection(rpc, "confirmed");
      const payer = new PublicKey(solAddr);
      const cardList = cards && cards.length > 0 ? cards.join(",") : "none";
      const memo = `KhoMueanDoem|KUB:96|contract:${CONTRACT}|holder:${kubAddr}|cards:${cardList}`;

      const dataBuf = Buffer.from(memo, "utf8");
      (dataBuf as unknown as { _isBuffer: boolean })._isBuffer = true;

      const ix = new TransactionInstruction({
        keys: [{ pubkey: payer, isSigner: true, isWritable: true }],
        programId: new PublicKey(MEMO_PROGRAM_STR),
        data: dataBuf,
      });

      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash("confirmed");
      const msgV0 = new TransactionMessage({
        payerKey: payer,
        recentBlockhash: blockhash,
        instructions: [ix],
      }).compileToV0Message();
      const vtx = new VersionedTransaction(msgV0);
      const origSerialize = vtx.serialize.bind(vtx);
      vtx.serialize = () => {
        const out = Buffer.from(origSerialize());
        (out as unknown as { _isBuffer: boolean })._isBuffer = true;
        return out;
      };

      const signed = await phantom.signTransaction(vtx);
      const signature = await connection.sendRawTransaction(signed.serialize(), { skipPreflight: false });
      await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, "confirmed");

      setTxSig(signature);
      setMemoSent(memo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ส่ง Solana Memo ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  };

  const upgradeGold = async (cardId: number) => {
    setError(null);
    const eth = (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
    if (!eth) {
      setError("กรุณาเชื่อมต่อ MetaMask / KUB Wallet ก่อน");
      return;
    }
    setGoldBusy(cardId);
    try {
      const wallet = createWalletClient({ chain: MEMORY_CHAIN, transport: custom(eth) });
      const [addr] = await wallet.requestAddresses();
      try { await wallet.switchChain({ id: MEMORY_CHAIN.id }); }
      catch { await wallet.addChain({ chain: MEMORY_CHAIN }); await wallet.switchChain({ id: MEMORY_CHAIN.id }); }

      const gasPrice = await kubReader.getGasPrice();
      const approveHash = await wallet.writeContract({
        address: USDT_CONTRACT,
        abi: ERC20_APPROVE_ABI,
        functionName: "approve",
        args: [GOLD_CONTRACT, GOLD_PRICE],
        account: addr,
        type: "legacy",
        gasPrice,
      });
      await kubReader.waitForTransactionReceipt({ hash: approveHash });

      const mintGasPrice = await kubReader.getGasPrice();
      const mintHash = await wallet.writeContract({
        address: GOLD_CONTRACT,
        abi: GOLD_ABI,
        functionName: "mintGold",
        args: [BigInt(cardId)],
        account: addr,
        type: "legacy",
        gasPrice: mintGasPrice,
      });
      await kubReader.waitForTransactionReceipt({ hash: mintHash });
      setGoldTx(mintHash);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อัปเกรดฉบับทองไม่สำเร็จ");
    } finally {
      setGoldBusy(null);
    }
  };

  const solscanUrl = txSig
    ? `https://solscan.io/tx/${txSig}${cluster === "devnet" ? "?cluster=devnet" : ""}`
    : null;

  return (
    <main
      className="cover"
      style={{
        position: "static",
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div className="card welcome" style={{ maxWidth: 520, width: "100%", textAlign: "left" }}>
        <div className="shop" style={{ marginBottom: 14 }}>
          <River />
          <div className="awning" />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <h1 style={{ margin: 0, fontSize: "1.4rem" }}>Solana Memory Passport</h1>
          <Link href="/" className="ghost" style={{ width: "auto", marginTop: 0, display: "inline-flex", alignItems: "center", minHeight: 36, padding: "6px 14px", borderRadius: 12, textDecoration: "none" }}>
            กลับหน้าเกม
          </Link>
        </div>
        <p className="small" style={{ marginTop: 6 }}>
          บันทึกหลักฐานข้ามเชนจากการ์ด KUB Mainnet ลงบน Solana ด้วย Memo tx (ไม่ใช่ NFT บน Solana)
        </p>

        <section style={{ marginTop: 14 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>1. ตรวจสอบการ์ดบน KUB Mainnet</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <input
              type="text"
              value={kubAddr}
              onChange={(e) => setKubAddr(e.target.value.trim())}
              placeholder="0x... (KUB address)"
              style={{ flex: 1, minWidth: 200, padding: "10px 12px", borderRadius: 12, border: "1px solid #d4c49a", background: "#fffaf0", color: "#3d3627", font: "inherit" }}
            />
            <button className="ghost" style={{ width: "auto", marginTop: 0 }} onClick={() => readKubCards(kubAddr)} disabled={loadingKub}>
              {loadingKub ? "กำลังอ่าน..." : "เช็กการ์ด"}
            </button>
            <button className="ghost" style={{ width: "auto", marginTop: 0 }} onClick={connectKub} disabled={loadingKub}>
              ดึงจาก Wallet
            </button>
          </div>
          {cards !== null && (
            <div className="small" style={{ padding: "8px 12px", borderRadius: 10, background: "#f5ebd1", color: "#3d3627" }}>
              {cards.length > 0 ? (
                <>
                  พบการ์ด <b>{cards.length}</b> ใบ:{" "}
                  {cards.map((id) => `#${id} ${CARD_TITLE[id] ?? ""}`).join(" · ")}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                    {cards.map((id) => (
                      <button
                        key={id}
                        className="go"
                        style={{ width: "auto", marginTop: 0, padding: "6px 12px", fontSize: "0.82rem", minHeight: 34 }}
                        onClick={() => upgradeGold(id)}
                        disabled={goldBusy !== null}
                      >
                        {goldBusy === id ? "กำลังอัปเกรด..." : `อัปเป็นฉบับทอง #${id} (0.01 USDT)`}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                "ยังไม่พบการ์ดใน address นี้ (ยังทดสอบประทับตราได้ด้วย cards:none)"
              )}
            </div>
          )}
          {goldTx && (
            <div className="small" style={{ marginTop: 8, padding: "8px 12px", borderRadius: 10, background: "#e8f5e9", color: "#1b5e20" }}>
              <b>Gold Edition Minted!</b>{" "}
              <a href={`${EXPLORER}/tx/${goldTx}`} target="_blank" rel="noreferrer">
                ดูบน KubScan ↗
              </a>
            </div>
          )}
        </section>

        <section style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>2. เชื่อม Phantom & ประทับตรา Solana</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 8 }}>
            <label className="small">เครือข่าย:</label>
            <button
              className={cluster === "mainnet-beta" ? "go" : "ghost"}
              style={{ width: "auto", marginTop: 0, padding: "6px 14px", fontSize: "0.85rem", minHeight: 36 }}
              onClick={() => setCluster("mainnet-beta")}
            >
              Mainnet
            </button>
            <button
              className={cluster === "devnet" ? "go" : "ghost"}
              style={{ width: "auto", marginTop: 0, padding: "6px 14px", fontSize: "0.85rem", minHeight: 36 }}
              onClick={() => setCluster("devnet")}
            >
              Devnet
            </button>
          </div>

          {!solAddr ? (
            <button className="go" onClick={connectPhantom}>
              เชื่อมต่อ Phantom Wallet
            </button>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="small">Phantom: <code>{solAddr.slice(0, 6)}...{solAddr.slice(-4)}</code></div>
              <button className="go" onClick={stampSolana} disabled={busy}>
                {busy ? "กำลังส่ง Memo บน Solana..." : "ประทับตรา Memory Passport บน Solana"}
              </button>
            </div>
          )}
        </section>

        {error && (
          <p className="small" style={{ color: "#ff8a80", marginTop: 12 }}>
            {error}
          </p>
        )}

        {txSig && solscanUrl && (
          <section
            style={{
              marginTop: 16,
              padding: 14,
              borderRadius: 12,
              border: "1px solid #38d399",
              background: "rgba(56, 211, 153, 0.08)",
            }}
          >
            <div style={{ fontWeight: 700, fontSize: "1.05rem" }}>Memory Passport · Solana ✓</div>
            <div className="small" style={{ marginTop: 6, wordBreak: "break-all" }}>
              <b>Memo:</b> <code>{memoSent}</code>
            </div>
            <div className="small" style={{ marginTop: 6, wordBreak: "break-all" }}>
              <b>Signature:</b> <code>{txSig}</code>
            </div>
            <div style={{ marginTop: 10 }}>
              <a href={solscanUrl} target="_blank" rel="noreferrer" className="go" style={{ display: "inline-block", textDecoration: "none", padding: "8px 14px" }}>
                เปิดดูบน Solscan ↗
              </a>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
