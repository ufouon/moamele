from decimal import Decimal
import pytest

from app.payment_verifier import normalize_tx_hash, VerificationError


def test_normalize_hash_lowercases_valid_hash():
    value = "0x" + "A" * 64
    assert normalize_tx_hash(value) == "0x" + "a" * 64


def test_normalize_bscscan_url():
    value = "0x" + "1" * 64
    assert normalize_tx_hash("https://bscscan.com/tx/" + value) == value


@pytest.mark.parametrize("value", ["0x1234", "https://etherscan.io/tx/" + "a" * 64, "not-a-hash"])
def test_rejects_invalid_hash_or_explorer(value):
    with pytest.raises(VerificationError):
        normalize_tx_hash(value)
