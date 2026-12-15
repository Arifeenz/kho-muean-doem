// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1155} from "@openzeppelin/contracts@5.0.2/token/ERC1155/ERC1155.sol";
import {IERC1155} from "@openzeppelin/contracts@5.0.2/token/ERC1155/IERC1155.sol";
import {IERC20} from "@openzeppelin/contracts@5.0.2/token/ERC20/IERC20.sol";

/// @title Kho Muean Doem — Gold Edition Memory Cards (USDT Utility)
/// @notice Players who hold a memory card on KUB Mainnet can upgrade it to a
///         collectible Gold Edition by paying 0.01 USDT (6 decimals).
///         Compile with OpenZeppelin 5.0.2 and evmVersion = "istanbul".
contract MemoriesGold is ERC1155 {
    uint256 public constant PRICE = 10_000; // 0.01 USDT (6 decimals)

    address public immutable memories;
    address public immutable usdt;
    address public immutable treasury;

    mapping(address => mapping(uint256 => bool)) public goldClaimed;

    event GoldMinted(address indexed player, uint256 indexed tokenId);

    error MissingMemoryCard();
    error AlreadyGold();
    error TransferFailed();
    error Soulbound();

    constructor(address memories_, address usdt_, address treasury_)
        ERC1155("https://kho-muean-doem.vercel.app/nft/{id}.json")
    {
        memories = memories_;
        usdt = usdt_;
        treasury = treasury_;
    }

    /// @notice Upgrade an owned memory card to Gold Edition for 0.01 USDT.
    function mintGold(uint256 id) external {
        if (IERC1155(memories).balanceOf(msg.sender, id) == 0) revert MissingMemoryCard();
        if (goldClaimed[msg.sender][id]) revert AlreadyGold();

        goldClaimed[msg.sender][id] = true;
        if (!IERC20(usdt).transferFrom(msg.sender, treasury, PRICE)) revert TransferFailed();

        uint256[] memory ids = new uint256[](1);
        uint256[] memory values = new uint256[](1);
        ids[0] = id;
        values[0] = 1;
        _update(address(0), msg.sender, ids, values);

        emit GoldMinted(msg.sender, id);
    }

    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override {
        if (from != address(0) && to != address(0)) revert Soulbound();
        super._update(from, to, ids, values);
    }
}
