// Create a fresh game-server signer wallet. It never holds KUB.
// Address -> CLAIM_SIGNER_ADDRESS in onchain/.env (used at deploy).
// Private key -> Vercel env CLAIM_SIGNER_KEY only. Never commit it.
const { Wallet } = require("ethers");
const w = Wallet.createRandom();
console.log(`CLAIM_SIGNER_ADDRESS=${w.address}`);
console.log(`CLAIM_SIGNER_KEY=${w.privateKey}   <- Vercel only, do not commit`);
