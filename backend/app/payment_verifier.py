"""Read-only BSC USDT transfer verification. No wallet keys or signing capability."""
from __future__ import annotations

import asyncio
import itertools
from dataclasses import dataclass
from decimal import Decimal
from typing import Any

import httpx

TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"


class VerificationError(Exception):
    """Raised when a submitted transaction cannot be safely verified."""


@dataclass(frozen=True)
class BscPaymentConfig:
    rpc_url: str
    chain_id: int
    token_contract: str
    receiving_address: str
    token_decimals: int = 18
    required_confirmations: int = 15
    timeout_seconds: float = 12.0


@dataclass(frozen=True)
class TransferVerification:
    status: str
    tx_hash: str
    amount: Decimal | None = None
    block_number: int | None = None
    confirmations: int = 0
    sender: str | None = None
    recipient: str | None = None
    reason: str | None = None


def _address(value: str) -> str:
    if not isinstance(value, str) or len(value) != 42 or not value.startswith("0x"):
        raise VerificationError("Invalid EVM address")
    try:
        int(value[2:], 16)
    except ValueError as exc:
        raise VerificationError("Invalid EVM address") from exc
    return value.lower()


def normalize_tx_hash(value: str) -> str:
    candidate = value.strip()
    if "://" in candidate:
        from urllib.parse import urlparse
        parsed = urlparse(candidate)
        if parsed.netloc.lower() not in {"bscscan.com", "www.bscscan.com"}:
            raise VerificationError("Only BscScan transaction links are accepted")
        parts = [part for part in parsed.path.split("/") if part]
        if len(parts) != 2 or parts[0] != "tx":
            raise VerificationError("Invalid BscScan transaction URL")
        candidate = parts[1]
    if len(candidate) != 66 or not candidate.startswith("0x"):
        raise VerificationError("Invalid transaction hash")
    try:
        int(candidate[2:], 16)
    except ValueError as exc:
        raise VerificationError("Invalid transaction hash") from exc
    return candidate.lower()


class BscUsdtVerifier:
    def __init__(self, config: BscPaymentConfig, client: httpx.AsyncClient | None = None):
        self.config = config
        self.client = client
        _address(config.token_contract)
        _address(config.receiving_address)
        if config.chain_id != 56:
            raise ValueError("This payment verifier is restricted to BNB Smart Chain mainnet (chain ID 56)")
        if not 0 <= config.token_decimals <= 36:
            raise ValueError("Invalid token decimals")
        if config.required_confirmations < 1:
            raise ValueError("At least one confirmation is required")

    async def _rpc(self, method: str, params: list[Any]) -> Any:
        payload = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
        if self.client:
            response = await self.client.post(self.config.rpc_url, json=payload)
        else:
            async with httpx.AsyncClient(timeout=self.config.timeout_seconds) as client:
                response = await client.post(self.config.rpc_url, json=payload)
        response.raise_for_status()
        body = response.json()
        if body.get("error"):
            raise VerificationError(f"BSC RPC error: {body['error'].get('message', 'unknown error')}")
        if "result" not in body:
            raise VerificationError("Malformed BSC RPC response")
        return body["result"]

    async def verify(self, txid_or_url: str, expected_amount: Decimal) -> TransferVerification:
        tx_hash = normalize_tx_hash(txid_or_url)
        if not expected_amount.is_finite() or expected_amount <= 0:
            raise VerificationError("Invalid expected payment amount")

        chain_id = int(await self._rpc("eth_chainId", []), 16)
        if chain_id != self.config.chain_id:
            raise VerificationError("RPC endpoint is not connected to BNB Smart Chain mainnet")

        receipt = await self._rpc("eth_getTransactionReceipt", [tx_hash])
        if receipt is None:
            return TransferVerification("not_found", tx_hash, reason="Transaction or receipt not found")

        if int(receipt.get("status", "0x0"), 16) != 1:
            return TransferVerification("failed", tx_hash, reason="Transaction receipt failed")

        block_number = int(receipt["blockNumber"], 16)
        latest_block = int(await self._rpc("eth_blockNumber", []), 16)
        confirmations = max(0, latest_block - block_number + 1)

        token = _address(self.config.token_contract)
        destination = _address(self.config.receiving_address)
        matching: list[tuple[str, str, int]] = []
        for log in receipt.get("logs", []):
            if _address(log.get("address", "")) != token:
                continue
            topics = log.get("topics", [])
            if len(topics) != 3 or topics[0].lower() != TRANSFER_TOPIC:
                continue
            recipient_topic = topics[2].lower()
            sender_topic = topics[1].lower()
            if len(recipient_topic) != 66 or len(sender_topic) != 66:
                continue
            recipient = "0x" + recipient_topic[-40:]
            sender = "0x" + sender_topic[-40:]
            raw_amount = int(log.get("data", "0x0"), 16)
            if recipient == destination:
                matching.append((sender, recipient, raw_amount))

        if not matching:
            return TransferVerification("rejected", tx_hash, block_number=block_number,
                                        confirmations=confirmations, reason="No USDT Transfer to the configured wallet")
        if len(matching) != 1:
            return TransferVerification("manual_review", tx_hash, block_number=block_number,
                                        confirmations=confirmations, reason="Multiple matching token transfers require manual review")
        expected_atomic = int(expected_amount * (Decimal(10) ** self.config.token_decimals))
        if Decimal(expected_atomic) != expected_amount * (Decimal(10) ** self.config.token_decimals):
            return TransferVerification("rejected", tx_hash, block_number=block_number,
                                        confirmations=confirmations, reason="Expected amount has excessive precision")
        exact = [item for item in matching if item[2] == expected_atomic]
        if not exact:
            actual = sum((Decimal(item[2]) / (Decimal(10) ** self.config.token_decimals) for item in matching), Decimal(0))
            return TransferVerification("amount_mismatch", tx_hash, amount=actual, block_number=block_number,
                                        confirmations=confirmations, reason="Transferred amount does not match order")
        if confirmations < self.config.required_confirmations:
            sender, recipient, raw_amount = exact[0]
            return TransferVerification("pending_confirmations", tx_hash,
                amount=Decimal(raw_amount) / (Decimal(10) ** self.config.token_decimals),
                block_number=block_number, confirmations=confirmations, sender=sender, recipient=recipient)

        sender, recipient, raw_amount = exact[0]
        return TransferVerification("confirmed", tx_hash,
            amount=Decimal(raw_amount) / (Decimal(10) ** self.config.token_decimals),
            block_number=block_number, confirmations=confirmations, sender=sender, recipient=recipient)
