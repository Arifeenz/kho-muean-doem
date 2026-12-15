# ขอเหมือนเดิม — Memory Cards on KUB Chain

Contract ERC-1155 แบบโอนไม่ได้ (soulbound) การ์ดแต่ละใบพิสูจน์ว่าผู้เล่นจำลูกค้าประจำคนนั้นได้จริง

| tokenId | การ์ด | วิธีได้ |
| --- | --- | --- |
| 1 | ตั๋วเรือเที่ยวสุดท้าย · ลุงสมบัติ | `claim(1, sig)` — ลายเซ็นจากเซิร์ฟเวอร์เกมหลังถึงระดับรู้ใจ |
| 2 | แก้วชาชักแลกตำ · บังหมาน | `claim(2, sig)` |
| 5 | ภาพวาดสีเทียนของหลาน · ป้าคำแก้ว | `claim(5, sig)` |
| 100 | หน้าสุดท้ายของสมุดแม่ | `claimMomPage()` — contract ตรวจเองว่าถือ 1, 2, 5 ครบ |

- claim ได้ใบละครั้งต่อ wallet
- โอนไม่ได้ (`Soulbound` revert) เพราะความทรงจำซื้อขายไม่ได้
- ข้อความที่เซิร์ฟเวอร์เซ็น: `personal_sign(claimHash(player, tokenId))` โดย `claimHash = keccak256(abi.encodePacked(contract, chainId, player, tokenId))`
- ถ้า `signer == address(0)` จะ claim ได้โดยไม่ต้องมีลายเซ็น (โหมดสำรอง ไม่มีระบบกันโกง)
- Metadata: `https://kho-muean-doem.vercel.app/nft/{id}.json` (ไฟล์อยู่ใน `public/nft/` ของเกม)
- Compile ด้วย Solidity 0.8.24, **EVM `istanbul`**, OpenZeppelin **5.0.2** (ล็อกเวอร์ชันไว้) ตามที่ Builder Hub กำหนด เพราะ KUB Mainnet ไม่รับ PUSH0 / MCOPY / TSTORE / BASEFEE แต่ testnet รับ deploy บน testnet ผ่านจึงไม่ได้แปลว่า Mainnet จะผ่าน
- KUB Mainnet **ไม่มี EIP-1559** สคริปต์ deploy และเกมส่ง **legacy transaction (type 0)** โดยอ่าน `gasPrice` จาก chain ทุกครั้ง ไม่ hard-code
- Mint ผ่าน `_update` โดยไม่เรียก `onERC1155Received` เพราะผู้เล่น KUB Wallet เป็น smart account ที่อาจไม่มี hook นี้ (มีเทสครอบไว้)
- ไม่มีการเช็ก `tx.origin` (smart account จะโดนบล็อก) และผู้เล่นไม่ต้องเซ็นข้อความใด ๆ มีแค่เซิร์ฟเวอร์เกมที่เซ็น

## Deploy (สำหรับ Man)

ต้องมี Node.js 18+ และ wallet ที่มี KUB บน Mainnet นิดหน่อยไว้จ่ายค่า gas

```bash
cd onchain
npm install
npm test                 # ต้องขึ้น 8 passing
npm run signer           # สร้าง signer wallet ใหม่ของเซิร์ฟเวอร์เกม
```

`npm run signer` จะพิมพ์ 2 บรรทัด:
- `CLAIM_SIGNER_ADDRESS=0x…` → ใส่ใน `onchain/.env`
- `CLAIM_SIGNER_KEY=0x…` → ส่งให้ Feen ใส่ใน **Vercel → Settings → Environment Variables** เท่านั้น ห้าม commit ห้ามแปะในแชทกลุ่ม

สร้างไฟล์ `onchain/.env` จาก `.env.example`:

```
DEPLOYER_KEY=0x…private key ของ wallet ที่มี KUB…
CLAIM_SIGNER_ADDRESS=0x…
```

ซ้อมบน testnet ก่อนถ้ามี tKUB (ไม่บังคับ) แล้ว deploy จริง:

```bash
npm run deploy:testnet   # ไม่บังคับ
npm run deploy:kub       # KUB Mainnet (chainId 96)
```

สคริปต์จะพิมพ์ **Contract address**, **Deploy tx hash** และลิงก์ KUB Scan ให้ส่งให้ Feen ทันที

### Verify source บน KUB Scan

สคริปต์ deploy จะพิมพ์คำสั่ง verify ให้ครบทุก argument แล้ว ก๊อปไปรันได้เลย:

```bash
npx hardhat verify --network kub <CONTRACT_ADDRESS> "https://kho-muean-doem.vercel.app/nft/{id}.json" <SIGNER_ADDRESS> <OWNER_ADDRESS>
```

ใช้ `customChains` ของ KubScan ใน `hardhat.config.js` แล้ว (apiKey เป็น `no-api-key`)

### ทางเลือก: deploy ด้วย Remix

1. เปิด https://remix.ethereum.org แล้วสร้างไฟล์ `KhoMueanDoemMemories.sol` วางโค้ดจาก `contracts/`
2. Solidity compiler: `0.8.24` · Advanced → EVM **`istanbul`** · เปิด optimizer 200
3. แก้ import ให้ชี้เวอร์ชันที่ล็อกไว้ เช่น `@openzeppelin/contracts@5.0.2/token/ERC1155/ERC1155.sol`
4. Deploy → Environment `Injected Provider - MetaMask` (เลือก KUB Mainnet chainId 96) และตั้ง gas แบบ legacy ใน MetaMask ถ้ามันถาม
5. Constructor: `uri_` = `https://kho-muean-doem.vercel.app/nft/{id}.json`, `signer_` = signer address, `owner_` = address ของ Man

## ข้อมูลเครือข่าย

| | Mainnet | Testnet |
| --- | --- | --- |
| RPC | https://rpc.bitkubchain.io | https://rpc-testnet.bitkubchain.io |
| Chain ID | 96 | 25925 |
| Explorer | https://kubscan.com | https://testnet.kubscan.com |

ที่มา: https://docs.kubchain.com/about-kub/connect-to-kub

## ทำไมถึงออกแบบแบบนี้

เงินในเกม วัตถุดิบ และคะแนน อยู่นอก chain เพื่อให้เกมเปิดแล้วเล่นได้ทันทีโดยไม่ต้องมี wallet สิ่งที่ขึ้น KUB คือความทรงจำ ซึ่งต้องการความถาวรและความเป็นเจ้าของ การ์ดพิสูจน์ว่าผู้เล่นจำลูกค้าคนนั้นได้จริง ซื้อไม่ได้ โอนไม่ได้ ติดตัวไปทุกเครื่อง และเมื่อจำครบทุกคน contract จะปลดหน้าสุดท้ายของสมุดแม่ให้เองโดยไม่ต้องพึ่งเซิร์ฟเวอร์
