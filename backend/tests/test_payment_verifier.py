from decimal import Decimal
import json

import httpx
import pytest

from app.payment_verifier import (
    BscPaymentConfig,
    BscUsdtVerifier,
    VerificationError,
    normalize_tx_hash,
)

TX = "0x" + "1" * 64
TOKEN = "0x" + "2" * 40
WALLET = "0x" + "3" * 40
SENDER = "0x" + "4" * 40
TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"


def topic_address(address: str) -> str:
    return "0x" + ("0" * 24) + address[2:]


def transfer_log(amount: int, recipient: str = WALLET, sender: str = SENDER):
    return {
        "address": TOKEN,
        "topics": [TOPIC, topic_address(sender), topic_address(recipient)],
        "data": hex(amount),
    }


def rpc_client(receipt, latest_block=120, chain_id="0x38"):
    replies = {
        "eth_chainId": chain_id,
        "eth_getTransactionReceipt": receipt,
        "eth_blockNumber": hex(latest_block),
    }

    async def handler(request: httpx.Request):
        payload = json.loads(request.content)
        return httpx.Response(200, json={"jsonrpc": "2.0", "id": 1, "result": replies[payload["method"]]})

    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def verifier(client, confirmations=15):
    return BscUsdtVerifier(
        BscPaymentConfig(
            rpc_url="https://rpc.example.invalid",
            chain_id=56,
            token_contract=TOKEN,
            receiving_address=WALLET,
            token_decimals=18,
            required_confirmations=confirmations,
        ),
        client=client,
    )


def receipt(logs, status="0x1", block="0x64"):
    return {"status": status, "blockNumber": block, "logs": logs}


def test_normalize_hash_lowercases_valid_hash():
    value = "0x" + "A" * 64
    assert normalize_tx_hash(value) == "0x" + "a" * 64


def test_normalize_bscscan_url():
    assert normalize_tx_hash("https://bscscan.com/tx/" + TX) == TX


@pytest.mark.parametrize("value", ["0x1234", "https://etherscan.io/tx/" + "a" * 64, "not-a-hash"])
def test_rejects_invalid_hash_or_explorer(value):
    with pytest.raises(VerificationError):
        normalize_tx_hash(value)


@pytest.mark.asyncio
async def test_exact_transfer_is_confirmed():
    client = rpc_client(receipt([transfer_log(20 * 10**18)]), latest_block=120)
    async with client:
        result = await verifier(client).verify(TX, Decimal("20"))
    assert result.status == "confirmed"
    assert result.amount == Decimal("20")
    assert result.confirmations == 21
    assert result.recipient == WALLET


@pytest.mark.asyncio
async def test_transfer_waits_for_required_confirmations():
    client = rpc_client(receipt([transfer_log(20 * 10**18)]), latest_block=105)
    async with client:
        result = await verifier(client, confirmations=15).verify(TX, Decimal("20"))
    assert result.status == "pending_confirmations"
    assert result.confirmations == 6


@pytest.mark.asyncio
async def test_wrong_amount_is_manual_review():
    client = rpc_client(receipt([transfer_log(19 * 10**18)]))
    async with client:
        result = await verifier(client).verify(TX, Decimal("20"))
    assert result.status == "amount_mismatch"
    assert result.amount == Decimal("19")


@pytest.mark.asyncio
async def test_multiple_payments_to_wallet_are_manual_review():
    client = rpc_client(receipt([
        transfer_log(20 * 10**18, sender=SENDER),
        transfer_log(20 * 10**18, sender="0x" + "5" * 40),
    ]))
    async with client:
        result = await verifier(client).verify(TX, Decimal("20"))
    assert result.status == "manual_review"


@pytest.mark.asyncio
async def test_transfer_to_other_wallet_is_rejected():
    client = rpc_client(receipt([transfer_log(20 * 10**18, recipient="0x" + "6" * 40)]))
    async with client:
        result = await verifier(client).verify(TX, Decimal("20"))
    assert result.status == "rejected"


@pytest.mark.asyncio
async def test_failed_receipt_is_rejected():
    client = rpc_client(receipt([], status="0x0"))
    async with client:
        result = await verifier(client).verify(TX, Decimal("20"))
    assert result.status == "failed"


@pytest.mark.asyncio
async def test_wrong_chain_is_rejected():
    client = rpc_client(receipt([transfer_log(20 * 10**18)]), chain_id="0x1")
    async with client:
        with pytest.raises(VerificationError, match="BNB Smart Chain"):
            await verifier(client).verify(TX, Decimal("20"))


@pytest.mark.asyncio
async def test_missing_receipt_is_not_found():
    client = rpc_client(None)
    async with client:
        result = await verifier(client).verify(TX, Decimal("20"))
    assert result.status == "not_found"

from fastapi import HTTPException
from app.main import resolve_order_amount


@pytest.mark.parametrize(
    ("plan", "purpose", "capital", "expected"),
    [
        ("starter", "initial_plan", None, Decimal("20.00")),
        ("pro", "initial_plan", None, Decimal("45.00")),
        ("elite", "initial_plan", None, Decimal("85.00")),
        ("starter", "license_fee", None, Decimal("40.00")),
        ("starter", "api_token_fee", None, Decimal("70.00")),
        ("pro", "trading_capital", Decimal("100"), Decimal("100")),
        ("elite", "trading_capital", Decimal("1000"), Decimal("1000")),
        ("starter", "trading_capital", Decimal("250.50"), Decimal("250.50")),
    ],
)
def test_resolve_order_amount(plan, purpose, capital, expected):
    assert resolve_order_amount(plan, purpose, capital) == expected


@pytest.mark.parametrize("capital", [Decimal("99.99"), Decimal("1000.01"), Decimal("0"), Decimal("-1")])
def test_trading_capital_rejects_out_of_range(capital):
    with pytest.raises(HTTPException) as exc:
        resolve_order_amount("starter", "trading_capital", capital)
    assert exc.value.status_code == 400


def test_trading_capital_rejects_more_than_two_decimal_places():
    with pytest.raises(HTTPException):
        resolve_order_amount("starter", "trading_capital", Decimal("100.001"))


def test_fixed_fee_does_not_accept_client_capital_amount():
    with pytest.raises(HTTPException):
        resolve_order_amount("starter", "license_fee", Decimal("100"))


def test_unknown_payment_purpose_is_rejected():
    with pytest.raises(HTTPException):
        resolve_order_amount("starter", "unrecognized")
