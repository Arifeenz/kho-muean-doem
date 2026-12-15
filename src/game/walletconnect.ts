import type { EIP1193Provider } from "viem";
import type EthereumProviderType from "@walletconnect/ethereum-provider";
import { MEMORY_CHAIN } from "./memory";

/**
 * WalletConnect v2 for KUB Wallet (Builder Hub kit: WalletConnect first, EIP-6963 for in-app browsers).
 * Loaded on demand so the game itself never pays for it. KUB Wallet's WalletConnect session is Mainnet only.
 */
const PROJECT_ID = process.env.NEXT_PUBLIC_WC_PROJECT_ID || "f4ef303c98116391317da49099fd2893";
const RPC = MEMORY_CHAIN.id === 96 ? "https://rpc.bitkubchain.io" : MEMORY_CHAIN.rpcUrls.default.http[0];

const URI_TIMEOUT_MS = 15_000;

type WC = Awaited<ReturnType<typeof EthereumProviderType.init>>;
let wc: WC | null = null;

async function getWC(): Promise<WC> {
  if (wc) return wc;
  const { EthereumProvider } = await import("@walletconnect/ethereum-provider");
  const origin = window.location.origin;
  wc = await EthereumProvider.init({
    projectId: PROJECT_ID,
    optionalChains: [MEMORY_CHAIN.id],
    rpcMap: { [MEMORY_CHAIN.id]: RPC },
    showQrModal: false,
    metadata: {
      name: "ขอเหมือนเดิม · The Usual, Please!",
      description: "Cozy Thai som tam stall. Remember your regulars and keep the memory on KUB Chain.",
      url: origin,
      icons: [`${origin}/favicon.ico`],
    },
  });
  return wc;
}

/** Stale pairings: disconnect, clear wc@2* keys, start fresh. */
export async function resetWalletConnect() {
  try { await wc?.disconnect(); } catch { /* already gone */ }
  wc = null;
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("wc@2")) localStorage.removeItem(k);
  } catch { /* storage unavailable */ }
}

/**
 * Connect KUB Wallet over WalletConnect. `onUri` gets the pairing URI to show as a QR code
 * (desktop) or open as a deep link (mobile).
 */
export async function connectWalletConnect(onUri: (uri: string) => void, onDisconnect: () => void) {
  const fail = () => new Error("ต่อเซิร์ฟเวอร์ WalletConnect ไม่ได้ ลองใหม่อีกครั้ง หรือเปิดเกมในเบราว์เซอร์ของแอป KUB Wallet");
  const p = await Promise.race([getWC(), new Promise<never>((_, no) => setTimeout(() => no(fail()), URI_TIMEOUT_MS))]);
  if (p.session && p.accounts[0]) return { provider: p as unknown as EIP1193Provider, address: p.accounts[0] as `0x${string}` };
  // Give up if no pairing URI arrives in time; once the QR is up, wait as long as the player needs.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const noUri = new Promise<never>((_, no) => { timer = setTimeout(() => no(fail()), URI_TIMEOUT_MS); });
  const handler = (uri: string) => { clearTimeout(timer); onUri(uri); };
  p.on("display_uri", handler);
  try {
    await Promise.race([p.connect(), noUri]);
  } catch (e) {
    await resetWalletConnect();
    throw e;
  } finally {
    clearTimeout(timer);
    p.removeListener("display_uri", handler);
  }
  p.on("disconnect", onDisconnect);
  return { provider: p as unknown as EIP1193Provider, address: p.accounts[0] as `0x${string}` };
}

export const kubWalletLink = (uri: string) => `https://applink.kubwallet.com/wc?uri=${encodeURIComponent(uri)}`;
export const kubWalletScheme = (uri: string) => `kubwallet://wc?uri=${encodeURIComponent(uri)}`;
