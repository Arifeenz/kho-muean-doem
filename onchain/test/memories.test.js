const { expect } = require("chai");
const { ethers } = require("hardhat");

const URI = "https://kho-muean-doem.vercel.app/nft/{id}.json";

async function deploy(withSigner = true) {
  const [owner, player, other, server] = await ethers.getSigners();
  const C = await ethers.getContractFactory("KhoMueanDoemMemories");
  const c = await C.deploy(URI, withSigner ? server.address : ethers.ZeroAddress, owner.address);
  const sign = async (who, id, by = server) => by.signMessage(ethers.getBytes(await c.claimHash(who.address, id)));
  return { c, owner, player, other, server, sign };
}

describe("KhoMueanDoemMemories", () => {
  it("mints a regular's card with a valid server signature", async () => {
    const { c, player, sign } = await deploy();
    await expect(c.connect(player).claim(1, await sign(player, 1)))
      .to.emit(c, "MemoryClaimed").withArgs(player.address, 1);
    expect(await c.balanceOf(player.address, 1)).to.equal(1n);
    expect(await c.claimed(player.address, 1)).to.equal(true);
  });

  it("rejects a forged signature and a signature meant for someone else", async () => {
    const { c, player, other, sign } = await deploy();
    await expect(c.connect(player).claim(1, await sign(player, 1, other))).to.be.revertedWithCustomError(c, "BadSignature");
    await expect(c.connect(other).claim(1, await sign(player, 1))).to.be.revertedWithCustomError(c, "BadSignature");
    await expect(c.connect(player).claim(2, await sign(player, 1))).to.be.revertedWithCustomError(c, "BadSignature");
  });

  it("allows each card once per wallet and only for known customers", async () => {
    const { c, player, sign } = await deploy();
    await c.connect(player).claim(5, await sign(player, 5));
    await expect(c.connect(player).claim(5, await sign(player, 5))).to.be.revertedWithCustomError(c, "AlreadyClaimed");
    await expect(c.connect(player).claim(3, await sign(player, 3))).to.be.revertedWithCustomError(c, "UnknownCard");
    await expect(c.connect(player).claim(100, await sign(player, 100))).to.be.revertedWithCustomError(c, "UnknownCard");
  });

  it("unlocks Mom's page only when holding all three regulars", async () => {
    const { c, player, sign } = await deploy();
    await c.connect(player).claim(1, await sign(player, 1));
    await c.connect(player).claim(2, await sign(player, 2));
    await expect(c.connect(player).claimMomPage()).to.be.revertedWithCustomError(c, "MissingRegulars");
    await c.connect(player).claim(5, await sign(player, 5));
    await expect(c.connect(player).claimMomPage()).to.emit(c, "MemoryClaimed").withArgs(player.address, 100);
    await expect(c.connect(player).claimMomPage()).to.be.revertedWithCustomError(c, "AlreadyClaimed");
  });

  it("is soulbound: cards cannot be transferred", async () => {
    const { c, player, other, sign } = await deploy();
    await c.connect(player).claim(1, await sign(player, 1));
    await expect(c.connect(player).safeTransferFrom(player.address, other.address, 1, 1, "0x"))
      .to.be.revertedWithCustomError(c, "Soulbound");
  });

  it("fallback mode: no signer means open claims", async () => {
    const { c, player } = await deploy(false);
    await c.connect(player).claim(2, "0x");
    expect(await c.balanceOf(player.address, 2)).to.equal(1n);
  });

  it("mints to a contract wallet that has no ERC-1155 receiver hook (KUB Wallet smart accounts)", async () => {
    const { c, sign } = await deploy();
    const Acct = await ethers.getContractFactory("BareAccount");
    const acct = await Acct.deploy();
    const addr = await acct.getAddress();
    const sig = await sign({ address: addr }, 1);
    await acct.call(await c.getAddress(), c.interface.encodeFunctionData("claim", [1, sig]));
    expect(await c.balanceOf(addr, 1)).to.equal(1n);
  });

  it("only the owner can change signer and URI", async () => {
    const { c, owner, player } = await deploy();
    await expect(c.connect(player).setSigner(player.address)).to.be.revertedWithCustomError(c, "OwnableUnauthorizedAccount");
    await c.connect(owner).setURI("ipfs://x/{id}.json");
    expect(await c.uri(1)).to.equal("ipfs://x/{id}.json");
  });
});
