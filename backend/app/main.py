from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .auth import require_telegram_user
from .config import get_settings
from .database import Base, engine, get_db
from .models import PaymentOrder, utcnow
from .payment_verifier import BscPaymentConfig, BscUsdtVerifier, VerificationError

settings = get_settings()
Base.metadata.create_all(bind=engine)
app = FastAPI(title="MOAMELE Payment API", version="0.1.0")

PLANS = {"starter": Decimal("20.00"), "pro": Decimal("45.00"), "elite": Decimal("85.00")}


class CreateOrderRequest(BaseModel):
    plan_id: str = Field(min_length=3, max_length=20)
    purpose: str = Field(default="initial_plan", pattern="^(initial_plan|license_fee|api_token_fee|trading_capital)$")
    capital_amount_usdt: Decimal | None = None


class VerifyPaymentRequest(BaseModel):
    txid: str = Field(min_length=66, max_length=300)


def serialize_order(order: PaymentOrder) -> dict:
    return {
        "order_id": order.id,
        "purpose": order.purpose,
        "plan_id": order.plan_id,
        "amount_usdt": str(Decimal(order.amount_atomic) / (Decimal(10) ** settings.bsc_usdt_decimals)),
        "network": "BEP20",
        "chain_id": order.chain_id,
        "token_contract": order.token_contract,
        "receiving_address": order.receiving_address,
        "status": order.status,
        "txid": order.tx_hash,
        "confirmations": order.confirmations,
        "expires_at": order.expires_at.isoformat(),
        "failure_reason": order.failure_reason,
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "moamele-payment-api"}


@app.post("/api/payments/orders")
def create_order(payload: CreateOrderRequest, user: dict = Depends(require_telegram_user),
                 db: Session = Depends(get_db)):
    plan_id = payload.plan_id.lower()
    if plan_id not in PLANS:
        raise HTTPException(status_code=400, detail="Unknown subscription plan")

    fixed_fees = {"license_fee": Decimal("40.00"), "api_token_fee": Decimal("70.00")}
    if payload.purpose == "initial_plan":
        if payload.capital_amount_usdt is not None:
            raise HTTPException(status_code=400, detail="Capital amount is only valid for trading_capital")
        amount = PLANS[plan_id]
    elif payload.purpose in fixed_fees:
        if payload.capital_amount_usdt is not None:
            raise HTTPException(status_code=400, detail="Capital amount is not valid for this payment purpose")
        amount = fixed_fees[payload.purpose]
    else:
        amount = payload.capital_amount_usdt
        if amount is None or not amount.is_finite() or amount < Decimal("100") or amount > Decimal("1000"):
            raise HTTPException(status_code=400, detail="Trading capital must be between 100 and 1000 USDT")
        if amount.quantize(Decimal("0.01")) != amount:
            raise HTTPException(status_code=400, detail="Trading capital supports at most 2 decimal places")
    atomic = int(amount * (Decimal(10) ** settings.bsc_usdt_decimals))
    order = PaymentOrder(
        id=str(uuid4()), telegram_user_id=user["id"], plan_id=plan_id, purpose=payload.purpose, amount_atomic=atomic,
        chain_id=settings.bsc_chain_id, token_contract=settings.bsc_usdt_contract.lower(),
        receiving_address=settings.payment_receiving_address.lower(), status="awaiting_payment",
        expires_at=utcnow() + timedelta(minutes=settings.payment_order_ttl_minutes),
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return serialize_order(order)


@app.get("/api/payments/orders/{order_id}")
def get_order(order_id: str, user: dict = Depends(require_telegram_user), db: Session = Depends(get_db)):
    order = db.get(PaymentOrder, order_id)
    if not order or order.telegram_user_id != user["id"]:
        raise HTTPException(status_code=404, detail="Payment order not found")
    return serialize_order(order)


@app.post("/api/payments/orders/{order_id}/verify")
async def verify_order(order_id: str, payload: VerifyPaymentRequest,
                       user: dict = Depends(require_telegram_user), db: Session = Depends(get_db)):
    order = db.get(PaymentOrder, order_id)
    if not order or order.telegram_user_id != user["id"]:
        raise HTTPException(status_code=404, detail="Payment order not found")
    if order.status == "confirmed":
        return serialize_order(order)
    if order.tx_hash and order.tx_hash.lower() != payload.txid.lower():
        raise HTTPException(status_code=409, detail="A transaction is already attached to this order")
    if order.status in {"rejected", "manual_review", "expired"}:
        raise HTTPException(status_code=409, detail="This order requires support")
    if utcnow() > order.expires_at and not order.tx_hash:
        order.status = "manual_review"
        order.failure_reason = "Payment submitted after order expiry; manual review required"
        db.commit()
        raise HTTPException(status_code=409, detail="Order expired; contact support for payment review")

    verifier = BscUsdtVerifier(BscPaymentConfig(
        rpc_url=settings.bsc_rpc_url, chain_id=settings.bsc_chain_id,
        token_contract=settings.bsc_usdt_contract, receiving_address=settings.payment_receiving_address,
        token_decimals=settings.bsc_usdt_decimals,
        required_confirmations=settings.bsc_required_confirmations,
        timeout_seconds=settings.rpc_timeout_seconds,
    ))
    expected = Decimal(order.amount_atomic) / (Decimal(10) ** settings.bsc_usdt_decimals)
    try:
        result = await verifier.verify(payload.txid, expected)
    except VerificationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=502, detail="BSC verification service is temporarily unavailable")

    if result.status == "confirmed":
        order.status = "confirmed"
        order.tx_hash = result.tx_hash
        order.block_number = result.block_number
        order.confirmations = result.confirmations
        order.verified_at = utcnow()
    elif result.status == "pending_confirmations":
        order.status = "pending_confirmations"
        order.tx_hash = result.tx_hash
        order.block_number = result.block_number
        order.confirmations = result.confirmations
    elif result.status in {"amount_mismatch", "manual_review"}:
        order.status = "manual_review"
        order.tx_hash = result.tx_hash
        order.failure_reason = result.reason
        order.block_number = result.block_number
        order.confirmations = result.confirmations
    elif result.status == "not_found":
        order.status = "awaiting_payment"
        order.failure_reason = result.reason
    else:
        order.status = "rejected"
        order.tx_hash = result.tx_hash
        order.failure_reason = result.reason or result.status

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This transaction has already been submitted")
    db.refresh(order)
    return serialize_order(order)
