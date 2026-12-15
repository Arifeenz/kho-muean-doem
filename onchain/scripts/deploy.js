// Deploy KhoMueanDoemMemories.
//   npx hardhat run scripts/deploy.js --network kubTestnet   (rehearsal, tKUB)
//   npx hardhat run scripts/deploy.js --network kub          (KUB Mainnet, real KUB)
// Needs .env: DEPLOYER_KEY, CLAIM_SIGNER_ADDRESS. Optional: METADATA_URI, OWNER_ADDRESS.
const { ethers, network } = require("hardhat");

const EXPLORER = { kub: "https://kubscan.com", kubTestnet: "https://testnet.kubscan.com" };

async function main() {
  const [deployer] = await ethers.getSigners();
  if (!deployer) throw new Error("Set DEPLOYER_KEY in onchain/.env");
  const signer = process.env.CLAIM_SIGNER_ADDRESS ?? "";
  if (!ethers.isAddress(signer)) throw new Error("Set CLAIM_SIGNER_ADDRESS (run: npm run signer)");
  const uri = process.env.METADATA_URI || "https://kho-muean-doem.vercel.app/nft/{id}.json";
  const owner = process.env.OWNER_ADDRESS || deployer.address;

  const { chainId } = await ethers.provider.getNetwork();
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`Network   ${network.name} (chainId ${chainId})`);
  console.log(`Deployer  ${deployer.address}  balance ${ethers.formatEther(balance)} KUB`);
  console.log(`Signer    ${signer}`);
  console.log(`URI       ${uri}`);
  if (balance === 0n) throw new Error("Deployer has no KUB for gas");

  // KUB Mainnet has no EIP-1559: send a legacy (type 0) tx with gasPrice read from the chain.
  const { gasPrice } = await ethers.provider.getFeeData();
  console.log(`Gas price ${ethers.formatUnits(gasPrice ?? 0n, "gwei")} gwei (legacy tx)`);
  const C = await ethers.getContractFactory("KhoMueanDoemMemories");
  const c = await C.deploy(uri, signer, owner, { type: 0, gasPrice });
  const tx = c.deploymentTransaction();
  console.log(`Deploy tx ${tx.hash} … waiting`);
  await c.waitForDeployment();
  const address = await c.getAddress();
  const base = EXPLORER[network.name];
  console.log("\n=== DONE — send these to Feen ===");
  console.log(`Contract address: ${address}`);
  console.log(`Deploy tx hash:   ${tx.hash}`);
  if (base) console.log(`Explorer:         ${base}/address/${address}\n                  ${base}/tx/${tx.hash}`);
  console.log(`\nVerify:  npx hardhat verify --network ${network.name} ${address} "${uri}" ${signer} ${owner}`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
