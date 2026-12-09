# NFT Integration: การ์ดลูกค้ารู้ใจบน KUB Chain

เอกสารนี้คือข้อตกลงระหว่าง**ฝั่งเกม**กับ**ฝั่ง NFT** ว่าแต่ละฝั่งทำอะไร ส่งข้อมูลอะไรให้กัน และไฟล์ไหนเป็นของใคร
ถ้าจะเปลี่ยนอะไรในเอกสารนี้ ต้องเปิด PR และให้อีกฝั่งกด approve ก่อน merge

## สรุปในย่อหน้าเดียว

เมื่อผู้เล่นเสิร์ฟลูกค้าคนหนึ่งถูกจนถึงระดับ **รู้ใจ** (ลูกค้าพูดว่า "ขอเหมือนเดิม") ผู้เล่นจะ claim **การ์ดลูกค้ารู้ใจ** ของลูกค้าคนนั้นได้ 1 ใบ การ์ดเป็น ERC-1155 บน KUB Chain และผู้เล่นซื้อหรือ mint เองไม่ได้ ต้องได้มาจากการเล่นจริงเท่านั้น

## ใครดูแลอะไร

| ส่วน | เจ้าของ | ไฟล์ / โฟลเดอร์ |
|---|---|---|
| เกม, กติกา, ความสนิท, สิทธิ์ claim | ฝั่งเกม | `src/game/`, `src/components/` |
| Smart contract + เทส | ฝั่ง NFT | `contracts/` (Foundry project) |
| ข้อมูลการ์ด (metadata + รูป) | ฝั่ง NFT ทำไฟล์, ฝั่งเกมให้ข้อมูลลูกค้า | `public/cards/` |
| **จุดเชื่อมระหว่างเกมกับ chain** | ทั้งสองฝั่ง ต้องตกลงกันก่อนแก้ | `src/chain/` |
| API claim ฝั่ง server (เฟส B) | ฝั่ง NFT เขียน, ฝั่งเกมรีวิว | `src/app/api/claim/` |

ฝั่งเกมไม่แก้ `contracts/` และฝั่ง NFT ไม่แก้ `src/game/` ถ้าจำเป็นต้องแก้ข้ามฝั่ง ให้คุยกันก่อนแล้วเปิด PR ให้อีกฝั่งรีวิว

## การ์ด 1 ใบ = ลูกค้า 1 คน

- ERC-1155 เพราะลูกค้าคนเดียวกัน (เช่น ลุงสมบัติ) มีผู้เล่นหลายคน claim ได้ ทุกคนได้การ์ดชนิดเดียวกัน
- **1 wallet claim การ์ดของลูกค้าคนเดิมได้ครั้งเดียว**
- `tokenId` ผูกกับ `customer.id` แบบตายตัว **ห้ามเปลี่ยนหรือนำเลขกลับมาใช้ซ้ำ** แม้จะลบลูกค้าออกจากเกมแล้วก็ตาม
- ลูกค้าใหม่ได้ `tokenId` ถัดไปเสมอ ฝั่งเกมเป็นคนเพิ่มแถวในตารางนี้พร้อมกับ PR ที่เพิ่มลูกค้า

| tokenId | customer.id | ชื่อ | ภาค |
|---|---|---|---|
| 1 | isan-somboon | ลุงสมบัติ | อีสาน |
| 2 | south-man | บังหมาน | ใต้ |
| 3 | cen-nid | พี่นิด | ภาคกลาง |
| 4 | en-emma | Emma | ลูกค้าต่างชาติ |
| 5 | north-kamkaew | ป้าคำแก้ว | เหนือ |
| 6 | mix-mind | น้องมายด์ | ไทยคำอังกฤษคำ |
| 7 | isan-boonma | แม่ใหญ่บุญมา | อีสาน |
| 8 | south-yoh | ก๊ะเยาะ | ใต้ |
| 9 | en-mike | Mike | ลูกค้าต่างชาติ |
| 10 | north-jom | อ้ายจ๋อม | เหนือ |
| 11 | isan-ton | น้องต้น | อีสาน |
| 12 | cen-tong | พี่โต้ง | ภาคกลาง |

ตารางนี้จะย้ายเป็นโค้ดใน `src/chain/cards.ts` (ดูหัวข้อจุดเชื่อม) แล้วถือโค้ดเป็นหลัก

## Metadata ของการ์ด

ไฟล์ `public/cards/{tokenId}.json` ตามมาตรฐาน ERC-1155 metadata ฝั่ง contract ตั้ง URI เป็น `https://<โดเมนเกม>/cards/{id}.json`

```json
{
  "name": "ลุงสมบัติ · ลูกค้ารู้ใจ",
  "description": "ลูกค้าอีสานที่เดินเข้าร้านแล้วพูดว่า เอาคือเก่าเด้อ ได้จากการเสิร์ฟให้ถูกจนรู้ใจในเกมขอเหมือนเดิม",
  "image": "https://<โดเมนเกม>/cards/1.png",
  "attributes": [
    { "trait_type": "ภาค", "value": "อีสาน" },
    { "trait_type": "ร้าน", "value": "ร้านส้มตำ" },
    { "trait_type": "คำติดปาก", "value": "เอาคือเก่าเด้อ" }
  ]
}
```

**ห้ามใส่เมนูประจำ (`usual`) ใน metadata** เพราะ metadata ใครก็อ่านได้ ถ้าใส่ไว้ ทุกคนจะรู้คำตอบของเกมโดยไม่ต้องฟัง

รูปการ์ด: PNG ขนาด 1024×1024 ใช้รูปตัวละครจาก `Avatar.tsx` วางบนกรอบการ์ด ฝั่ง NFT ออกแบบกรอบ ส่วนฝั่งเกม export รูปตัวละครให้

### ข้อมูลเฉพาะของผู้เล่นแต่ละคน

การ์ด ERC-1155 ชนิดเดียวกันใช้ metadata เดียวกันทุกใบ จึงเก็บข้อมูลเฉพาะผู้เล่นไว้ใน metadata ไม่ได้ เช่น มาร้านกี่ครั้ง หรือรู้ใจตั้งแต่วันที่เท่าไร ให้ contract **ปล่อย event ตอน mint** แทน:

```solidity
event BondCertified(address indexed player, uint256 indexed tokenId, uint32 visits, uint32 gameDay);
```

หน้าโปรไฟล์ในอนาคตจะอ่าน event นี้มาแสดง

## Smart contract

ใช้ OpenZeppelin เท่านั้น ห้ามเขียน logic สิทธิ์หรือการนับจำนวนเอง

- `ERC1155` + `AccessControl` + `Pausable` + `ERC1155Supply`
- Roles: `DEFAULT_ADMIN_ROLE` (wallet owner ของทีม, เก็บแยก), `MINTER_ROLE` (wallet ของ server เท่านั้น)

```solidity
// เรียกได้เฉพาะ MINTER_ROLE
function mintCard(address player, uint256 tokenId, uint32 visits, uint32 gameDay) external;
// revert ถ้า: ไม่ใช่ MINTER, paused, tokenId ไม่ได้เปิดใช้, player เคย claim tokenId นี้แล้ว

function setTokenEnabled(uint256 tokenId, bool enabled) external;   // admin เปิดการ์ดใหม่ตามตาราง
function hasClaimed(address player, uint256 tokenId) external view returns (bool);
function pause() external; function unpause() external;            // admin
function setURI(string calldata newUri) external;                   // admin
```

### เทสที่ต้องผ่านก่อน deploy (Foundry)

- [ ] wallet ที่ไม่มี `MINTER_ROLE` mint ไม่ได้
- [ ] mint การ์ดเดิมให้ wallet เดิมซ้ำไม่ได้
- [ ] mint `tokenId` ที่ยังไม่เปิดใช้ไม่ได้
- [ ] pause แล้ว mint ไม่ได้, unpause แล้ว mint ได้
- [ ] mint สำเร็จแล้ว event `BondCertified` ออกมาพร้อมค่าที่ถูกต้อง
- [ ] `uri(tokenId)` คืน URL ที่ถูกต้อง

## จุดเชื่อมระหว่างเกมกับ chain (`src/chain/`)

ฝั่งเกมเรียกใช้แค่ฟังก์ชันในโฟลเดอร์นี้ ไม่เรียก wallet หรือ contract ตรงๆ ฝั่ง NFT จะเปลี่ยนวิธีทำข้างในยังไงก็ได้ ตราบใดที่รูปร่างของฟังก์ชันยังเหมือนเดิม

```ts
// src/chain/cards.ts
export const CARD_ID: Record<string, number>; // customer.id -> tokenId (ตามตารางข้างบน)

// src/chain/claim.ts
export type ClaimResult =
  | { status: "minted"; txHash: string; explorerUrl: string }
  | { status: "already-claimed" }
  | { status: "not-eligible"; reason: string }
  | { status: "error"; message: string };

/** เกมเรียกเมื่อผู้เล่นกดปุ่ม Claim ที่หน้าสรุปวันหรือในสมุดจด */
export async function claimCard(customerId: string): Promise<ClaimResult>;

/** แสดงสถานะปุ่ม: ยังไม่ connect / claim ได้ / claim แล้ว */
export async function cardStatus(customerId: string): Promise<"no-wallet" | "claimable" | "claimed">;
```

### Environment variables

| ตัวแปร | ฝั่ง | ใช้ทำอะไร |
|---|---|---|
| `NEXT_PUBLIC_KUB_CHAIN_ID` | browser | chain ID ของเครือข่ายที่ใช้ |
| `NEXT_PUBLIC_CARD_CONTRACT` | browser | address ของ contract การ์ด |
| `NEXT_PUBLIC_EXPLORER_URL` | browser | ลิงก์ดู transaction |
| `KUB_RPC_URL` | server เท่านั้น | RPC ที่ server ใช้ส่ง transaction |
| `MINTER_PRIVATE_KEY` | **server เท่านั้น** | wallet ที่มี `MINTER_ROLE` |

**ห้ามมี private key ในตัวแปรที่ขึ้นต้นด้วย `NEXT_PUBLIC_`** และห้าม commit ไฟล์ `.env*` ดูเพิ่มที่ `docs/SECURITY.md`

## Claim flow

### เฟส A: Playtest (ตอนนี้, testnet)

เกมยังไม่มี server และความสนิทอยู่ใน localStorage ซึ่งผู้เล่นแก้เองได้ จึง**ห้ามให้หน้าเว็บ mint เอง**

1. ผู้เล่นได้ลูกค้ารู้ใจ แล้วกด Claim
2. เกมเปิดฟอร์มให้กรอก wallet address พร้อมส่งชื่อลูกค้าและวันที่ในเกม (เช่น ผ่าน Google Form)
3. ฝั่ง NFT ตรวจดูคร่าวๆ แล้ว mint ให้เองด้วยสคริปต์ Foundry (`cast send`) บน **testnet**
4. ส่งลิงก์ explorer กลับให้ผู้เล่น

ช่วงนี้ `claimCard()` คืนค่า `{ status: "error", message: "เปิด claim จริงเร็วๆ นี้" }` และปุ่มลิงก์ไปที่ฟอร์ม

### เฟส B: ก่อนวันงาน / วันงาน

ต้องทำ `docs/SECURITY.md` ข้อ 1–3 ให้เสร็จก่อน (ผลการเสิร์ฟและความสนิทอยู่ใน DB ฝั่ง server)

```
ผู้เล่นกด Claim
  → เกม connect wallet แล้วขอให้เซ็นข้อความ (ไม่เสีย gas)
      "ขอเหมือนเดิม: claim การ์ด {customerId} · nonce {nonce}"
  → POST /api/claim { customerId, address, signature, nonce }
  → server ตรวจ: ลายเซ็นถูก address, nonce ยังไม่เคยใช้,
                ผู้เล่นคนนี้ถึงระดับรู้ใจกับลูกค้าคนนี้จริงใน DB,
                contract.hasClaimed() ยังเป็น false
  → server เรียก mintCard() ด้วย MINTER wallet (server จ่าย gas เอง)
  → คืน txHash ให้เกมแสดงลิงก์ explorer
```

ผู้เล่นไม่ต้องมีเหรียญ KUB ไว้จ่ายค่า gas

## สิ่งที่ฝั่ง NFT ต้องเช็กกับ KUB / Bitkub

ยังไม่ได้ยืนยัน ห้ามเดาค่า ให้ดูจาก KUB Docs หรือถามทีมงานในงาน แล้วกรอกในตาราง

| เรื่อง | ค่า | ที่มา |
|---|---|---|
| KUB testnet chain ID | | |
| KUB testnet RPC | | |
| Faucet (ขอเหรียญทดสอบ) | | |
| Explorer testnet | | |
| Wallet ที่แนะนำ (KUB Wallet / MetaMask / Bitkub NEXT) | | |
| งานมี gas sponsor หรือ paymaster ให้ไหม | | |
| ต้อง deploy บน mainnet หรือ testnet ตอนส่งงาน | | |
| KUB Docs MCP ต่อกับ AI ที่ทีมใช้ได้ไหม | | |

ข้อมูลที่ยืนยันแล้ว: KUB Chain เป็น EVM-compatible Layer 1 (mainnet chain ID 96) ใช้ Solidity, OpenZeppelin, Foundry และ viem ได้ตามปกติ

## Checklist

**ฝั่ง NFT**
- [ ] กรอกตาราง "สิ่งที่ต้องเช็ก" ด้านบน
- [ ] สร้าง Foundry project ใน `contracts/` เขียน contract และเทสให้ผ่านทุกข้อ
- [ ] Deploy บน testnet, เปิด tokenId 1–12, mint ทดสอบให้ wallet ในทีม 1 ใบ
- [ ] ทำรูปกรอบการ์ดและ metadata JSON 12 ไฟล์ใน `public/cards/`
- [ ] เขียน `src/chain/cards.ts` และ `claim.ts` แบบเฟส A
- [ ] เตรียมสคริปต์ mint ด้วยมือสำหรับช่วง playtest

**ฝั่งเกม**
- [ ] Export รูปตัวละครทั้ง 12 คนให้ฝั่ง NFT
- [ ] เปลี่ยนปุ่ม Claim (หน้าสรุปวัน + สมุดจด) ให้เรียก `claimCard()` / `cardStatus()`
- [ ] เพิ่มแถวในตาราง tokenId ทุกครั้งที่เพิ่มลูกค้า
- [ ] เฟส B: ย้ายการตรวจคำตอบ ความสนิท และสิทธิ์ claim ไปที่ server ตาม `docs/SECURITY.md`

**ตัดสินใจร่วมกัน**
- [ ] จำกัดจำนวนการ์ดต่อชนิดไหม (ตอนนี้: ไม่จำกัด แต่ 1 wallet ได้ 1 ใบต่อลูกค้า)
- [ ] ถ้าความสนิทตกลงหลัง claim แล้ว การ์ดยังอยู่ไหม (ตอนนี้: อยู่ การ์ดคือหลักฐานว่า "เคย" รู้ใจกัน)
- [ ] วันงานใช้ testnet หรือ mainnet
