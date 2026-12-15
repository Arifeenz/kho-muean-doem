import { defineChain, encodePacked, keccak256, type Address, type Hex } from "viem";

const kub = { name: "KUB Coin", symbol: "KUB", decimals: 18 } as const;
const bitkub = defineChain({
  id: 96, name: "KUB Mainnet", nativeCurrency: kub,
  rpcUrls: { default: { http: ["https://rpc.bitkubchain.io"] } },
  blockExplorers: { default: { name: "KUB Scan", url: "https://kubscan.com" } },
});
const bitkubTestnet = defineChain({
  id: 25925, name: "KUB Testnet", nativeCurrency: { ...kub, name: "tKUB", symbol: "tKUB" }, testnet: true,
  rpcUrls: { default: { http: ["https://rpc-testnet.bitkubchain.io"] } },
  blockExplorers: { default: { name: "KUB Scan Testnet", url: "https://testnet.kubscan.com" } },
});

/** Memory card tokenIds on KUB Chain (see onchain/contracts/KhoMueanDoemMemories.sol). */
export const CARD_OF: Record<string, number> = { "isan-somboon": 1, "south-man": 2, "north-kamkaew": 5 };
export const REGULAR_CARDS = [1, 2, 5] as const;
export const MOM_PAGE = 100;
export const ALL_CARDS = [...REGULAR_CARDS, MOM_PAGE];

export const CARD_TITLE: Record<number, string> = {
  1: "ตั๋วเรือเที่ยวสุดท้าย",
  2: "แก้วชาชักแลกตำ",
  5: "ภาพวาดสีเทียนของหลาน",
  100: "หน้าสุดท้ายของสมุดแม่",
};

export const MEMORY_ABI = [
  { type: "function", name: "claim", stateMutability: "nonpayable", inputs: [{ name: "tokenId", type: "uint256" }, { name: "signature", type: "bytes" }], outputs: [] },
  { type: "function", name: "claimMomPage", stateMutability: "nonpayable", inputs: [], outputs: [] },
  { type: "function", name: "balanceOfBatch", stateMutability: "view", inputs: [{ name: "accounts", type: "address[]" }, { name: "ids", type: "uint256[]" }], outputs: [{ type: "uint256[]" }] },
  { type: "error", name: "AlreadyClaimed", inputs: [{ name: "tokenId", type: "uint256" }] },
  { type: "error", name: "BadSignature", inputs: [] },
  { type: "error", name: "MissingRegulars", inputs: [] },
  { type: "error", name: "UnknownCard", inputs: [{ name: "tokenId", type: "uint256" }] },
  { type: "error", name: "Soulbound", inputs: [] },
] as const;

const chainId = Number(process.env.NEXT_PUBLIC_KUB_CHAIN_ID || bitkub.id);
export const MEMORY_CHAIN = chainId === bitkubTestnet.id ? bitkubTestnet : bitkub;
export const EXPLORER = chainId === bitkubTestnet.id ? "https://testnet.kubscan.com" : "https://kubscan.com";

const rawAddress = process.env.NEXT_PUBLIC_MEMORY_CONTRACT ?? "";
export const MEMORY_CONTRACT: Address | null = /^0x[0-9a-fA-F]{40}$/.test(rawAddress) ? (rawAddress as Address) : null;

/** Same bytes the contract hashes: keccak256(abi.encodePacked(contract, chainId, player, tokenId)). */
export function claimHash(contract: Address, chain: number, player: Address, tokenId: number): Hex {
  return keccak256(encodePacked(["address", "uint256", "address", "uint256"], [contract, BigInt(chain), player, BigInt(tokenId)]));
}

export const isRegularCard = (id: number) => (REGULAR_CARDS as readonly number[]).includes(id);
