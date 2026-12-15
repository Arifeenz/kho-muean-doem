// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title Kho Muean Doem — Customer Memory Cards
/// @notice Each card proves a player truly remembered one regular customer.
///         Cards cannot be bought or transferred. Holding all three regulars
///         unlocks the last page of Mom's notebook (tokenId 100).
contract KhoMueanDoemMemories is ERC1155, Ownable {
    uint256 public constant SOMBOON = 1; // Uncle Somboon — The Last Ferry Ticket
    uint256 public constant MAN = 2; // Bang Man — The Tea-for-Som-Tam Glass
    uint256 public constant KAMKAEW = 5; // Aunt Kamkaew — The Grandson's Crayon Drawing
    uint256 public constant MOM_PAGE = 100; // Last page of Mom's notebook

    string public constant name = "Kho Muean Doem Memories";
    string public constant symbol = "KMDM";

    /// @notice Game server key that signs claims after verifying the player reached "known" bond.
    ///         address(0) disables signature checks (fallback mode, no anti-cheat).
    address public signer;

    mapping(address player => mapping(uint256 tokenId => bool)) public claimed;

    event MemoryClaimed(address indexed player, uint256 indexed tokenId);
    event SignerChanged(address indexed signer);

    error UnknownCard(uint256 tokenId);
    error AlreadyClaimed(uint256 tokenId);
    error BadSignature();
    error MissingRegulars();
    error Soulbound();

    constructor(string memory uri_, address signer_, address owner_) ERC1155(uri_) Ownable(owner_) {
        signer = signer_;
        emit SignerChanged(signer_);
    }

    /// @notice Claim the memory card for one regular. Caller pays gas.
    function claim(uint256 tokenId, bytes calldata signature) external {
        if (tokenId != SOMBOON && tokenId != MAN && tokenId != KAMKAEW) revert UnknownCard(tokenId);
        if (signer != address(0)) {
            bytes32 digest = MessageHashUtils.toEthSignedMessageHash(claimHash(msg.sender, tokenId));
            if (ECDSA.recover(digest, signature) != signer) revert BadSignature();
        }
        _claim(tokenId);
    }

    /// @notice Unlock Mom's last notebook page. Checked fully on-chain: must hold all three regulars.
    function claimMomPage() external {
        if (balanceOf(msg.sender, SOMBOON) == 0 || balanceOf(msg.sender, MAN) == 0 || balanceOf(msg.sender, KAMKAEW) == 0) {
            revert MissingRegulars();
        }
        _claim(MOM_PAGE);
    }

    /// @notice The hash the game server signs (EIP-191 personal_sign over these 32 bytes).
    function claimHash(address player, uint256 tokenId) public view returns (bytes32) {
        return keccak256(abi.encodePacked(address(this), block.chainid, player, tokenId));
    }

    function setSigner(address newSigner) external onlyOwner {
        signer = newSigner;
        emit SignerChanged(newSigner);
    }

    function setURI(string calldata newUri) external onlyOwner {
        _setURI(newUri);
    }

    function _claim(uint256 tokenId) private {
        if (claimed[msg.sender][tokenId]) revert AlreadyClaimed(tokenId);
        claimed[msg.sender][tokenId] = true;
        // Mint via _update, not _mint: KUB Wallet players are smart accounts and may not
        // implement onERC1155Received. Soulbound cards never need a receiver hook.
        uint256[] memory ids = new uint256[](1);
        uint256[] memory values = new uint256[](1);
        ids[0] = tokenId;
        values[0] = 1;
        _update(address(0), msg.sender, ids, values);
        emit MemoryClaimed(msg.sender, tokenId);
    }

    /// @dev Memories are earned, not traded: block every transfer except mint.
    function _update(address from, address to, uint256[] memory ids, uint256[] memory values) internal override {
        if (from != address(0) && to != address(0)) revert Soulbound();
        super._update(from, to, ids, values);
    }
}
