require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const accounts = process.env.DEPLOYER_KEY ? [process.env.DEPLOYER_KEY] : [];

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: { version: "0.8.24", settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "istanbul" } },
  // KUB Mainnet has no EIP-1559 and rejects PUSH0/MCOPY/TSTORE/BASEFEE: istanbul + legacy txs.
  networks: {
    kub: { url: "https://rpc.bitkubchain.io", chainId: 96, accounts },
    kubTestnet: { url: "https://rpc-testnet.bitkubchain.io", chainId: 25925, accounts },
  },
  etherscan: {
    apiKey: { kub: "no-api-key", kubTestnet: "no-api-key" },
    customChains: [
      { network: "kub", chainId: 96, urls: { apiURL: "https://www.kubscan.com/api", browserURL: "https://www.kubscan.com" } },
      { network: "kubTestnet", chainId: 25925, urls: { apiURL: "https://testnet.kubscan.com/api", browserURL: "https://testnet.kubscan.com" } },
    ],
  },
  sourcify: { enabled: false },
};

// Offline sandboxes only: SOLCJS=1 uses the npm solc build instead of downloading the compiler.
if (process.env.SOLCJS) {
  const { subtask } = require("hardhat/config");
  const { TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD } = require("hardhat/builtin-tasks/task-names");
  subtask(TASK_COMPILE_SOLIDITY_GET_SOLC_BUILD, async ({ solcVersion }) => ({
    compilerPath: require.resolve("solc/soljson.js"), isSolcJs: true, version: solcVersion, longVersion: require("solc").version(),
  }));
}
