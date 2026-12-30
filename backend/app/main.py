from datetime import datetime, timedelta, timezone
from decimal import Decimal
from uuid import uuid4
import re
import secrets

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .auth import require_telegram_user
from .config import get_settings
from .database import Base, engine, get_db
from .models import CustomerCredential, CustomerProfile, PaymentOrder, utcnow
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




class ProfileRequest(BaseModel):
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    phone: str = Field(min_length=6, max_length=32)

class ExchangeRequest(BaseModel):
    exchange: str = Field(min_length=2, max_length=24)


def require_confirmed_order(db: Session, order_id: str, user_id: int, purpose: str) -> PaymentOrder:
    order = db.get(PaymentOrder, order_id)
    if not order or order.telegram_user_id != user_id:
        raise HTTPException(status_code=404, detail="Payment order not found")
    if order.purpose != purpose or order.status != "confirmed":
        raise HTTPException(status_code=409, detail="Required payment is not confirmed")
    return order


def make_customer_code(prefix: str) -> str:
    # Cryptographically secure, MOAMELE-issued display identifier; not an exchange credential.
    raw = secrets.token_hex(8).upper()
    return f"{prefix}-" + "-".join((raw[:4], raw[4:8], raw[8:12], raw[12:16]))


@app.put("/api/onboarding/profile")
def save_customer_profile(payload: ProfileRequest, user: dict = Depends(require_telegram_user),
                          db: Session = Depends(get_db)):
    initial = db.query(PaymentOrder).filter_by(
        telegram_user_id=user["id"], purpose="initial_plan", status="confirmed"
    ).first()
    if not initial:
        raise HTTPException(status_code=409, detail="Initial plan payment must be confirmed first")
    email = payload.email.strip().lower()
    email_pattern = r"[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+"
    if not re.fullmatch(email_pattern, email):
        raise HTTPException(status_code=422, detail="آدرس ایمیل معتبر نیست.")
    phone_digits = re.sub(r"\D", "", payload.phone)
    if phone_digits.startswith("0098"):
        phone_digits = phone_digits[4:]
    elif phone_digits.startswith("98"):
        phone_digits = phone_digits[2:]
    elif phone_digits.startswith("0"):
        phone_digits = phone_digits[1:]
    if not re.fullmatch(r"9\d{9}", phone_digits):
        raise HTTPException(status_code=422, detail="شماره موبایل باید دقیقاً ۱۰ رقم و با ۹ شروع شود.")
    normalized_phone = "+98" + phone_digits
    profile = db.get(CustomerProfile, user["id"])
    if profile is None:
        profile = CustomerProfile(
            telegram_user_id=user["id"], first_name=payload.first_name.strip(),
            last_name=payload.last_name.strip(), email=email, phone=normalized_phone
        )
        db.add(profile)
    else:
        profile.first_name = payload.first_name.strip()
        profile.last_name = payload.last_name.strip()
        profile.email = email
        profile.phone = normalized_phone
    db.commit()
    return {"status": "saved", "message": "اطلاعات شما با موفقیت ثبت شد"}


@app.get("/api/onboarding/status")
def get_onboarding_status(user: dict = Depends(require_telegram_user), db: Session = Depends(get_db)):
    """Return the next owner-defined onboarding step without granting access."""
    user_id = user["id"]
    initial = db.query(PaymentOrder).filter_by(
        telegram_user_id=user_id, purpose="initial_plan", status="confirmed"
    ).order_by(PaymentOrder.created_at.desc()).first()
    profile = db.get(CustomerProfile, user_id)
    credentials = db.get(CustomerCredential, user_id)
    license_paid = db.query(PaymentOrder).filter_by(
        telegram_user_id=user_id, purpose="license_fee", status="confirmed"
    ).first() is not None
    api_paid = db.query(PaymentOrder).filter_by(
        telegram_user_id=user_id, purpose="api_token_fee", status="confirmed"
    ).first() is not None
    capital_paid = db.query(PaymentOrder).filter_by(
        telegram_user_id=user_id, purpose="trading_capital", status="confirmed"
    ).first() is not None

    if not initial:
        next_step = "initial_plan_payment"
    elif not profile:
        next_step = "customer_profile"
    elif not license_paid:
        next_step = "license_fee_payment"
    elif not credentials or not credentials.license_code:
        next_step = "license_code_issuance"
    elif not credentials.selected_exchange:
        next_step = "exchange_selection"
    elif not api_paid:
        next_step = "api_token_fee_payment"
    elif not credentials.api_token_code:
        next_step = "api_token_code_issuance"
    elif not capital_paid:
        next_step = "trading_capital_payment"
    else:
        next_step = "awaiting_final_activation_review"

    return {
        "next_step": next_step,
        "initial_plan_confirmed": initial is not None,
        "profile_completed": profile is not None,
        "license_fee_confirmed": license_paid,
        "license_issued": bool(credentials and credentials.license_code),
        "exchange_selected": bool(credentials and credentials.selected_exchange),
        "api_token_fee_confirmed": api_paid,
        "api_token_issued": bool(credentials and credentials.api_token_code),
        "trading_capital_confirmed": capital_paid,
        "subscription_active": False,
    }


@app.get("/api/onboarding/profile")
def get_customer_profile(user: dict = Depends(require_telegram_user), db: Session = Depends(get_db)):
    profile = db.get(CustomerProfile, user["id"])
    if not profile:
        raise HTTPException(status_code=404, detail="Customer profile not found")
    return {
        "first_name": profile.first_name, "last_name": profile.last_name,
        "email": profile.email, "phone": profile.phone,
    }


@app.put("/api/onboarding/exchange")
def save_selected_exchange(payload: ExchangeRequest, user: dict = Depends(require_telegram_user),
                           db: Session = Depends(get_db)):
    exchange = payload.exchange.strip().lower()
    allowed = {"toobit", "lbank", "ourbit"}
    if exchange not in allowed:
        raise HTTPException(status_code=400, detail="Unsupported exchange")
    profile = db.get(CustomerProfile, user["id"])
    if not profile:
        raise HTTPException(status_code=409, detail="Complete customer information first")
    credentials = db.get(CustomerCredential, user["id"])
    if credentials is None or not credentials.license_code:
        raise HTTPException(status_code=409, detail="A license must be issued before selecting an exchange")
    credentials.selected_exchange = exchange
    db.commit()
    return {"status": "saved", "exchange": exchange}


@app.get("/api/onboarding/credentials")
def get_customer_credentials(user: dict = Depends(require_telegram_user), db: Session = Depends(get_db)):
    credentials = db.get(CustomerCredential, user["id"])
    if not credentials:
        return {"license_code": None, "api_token_code": None, "selected_exchange": None}
    return {
        "license_code": credentials.license_code,
        "api_token_code": credentials.api_token_code,
        "selected_exchange": credentials.selected_exchange,
    }


@app.post("/api/onboarding/license/{order_id}/issue")
def issue_license_code(order_id: str, user: dict = Depends(require_telegram_user),
                       db: Session = Depends(get_db)):
    require_confirmed_order(db, order_id, user["id"], "license_fee")
    profile = db.get(CustomerProfile, user["id"])
    if not profile:
        raise HTTPException(status_code=409, detail="Complete customer information before license issuance")
    credentials = db.get(CustomerCredential, user["id"])
    if credentials is None:
        credentials = CustomerCredential(telegram_user_id=user["id"])
        db.add(credentials)
        db.flush()
    if not credentials.license_code:
        credentials.license_code = make_customer_code("MOA-LIC")
        credentials.license_issued_at = utcnow()
    db.commit()
    return {"license_code": credentials.license_code, "issued_at": credentials.license_issued_at.isoformat()}


@app.post("/api/onboarding/api-token/{order_id}/issue")
def issue_api_token_code(order_id: str, user: dict = Depends(require_telegram_user),
                         db: Session = Depends(get_db)):
    require_confirmed_order(db, order_id, user["id"], "api_token_fee")
    profile = db.get(CustomerProfile, user["id"])
    if not profile:
        raise HTTPException(status_code=409, detail="Complete customer information first")
    credentials = db.get(CustomerCredential, user["id"])
    if credentials is None or not credentials.license_code:
        raise HTTPException(status_code=409, detail="A license must be issued before API Token issuance")
    if not credentials.selected_exchange:
        raise HTTPException(status_code=409, detail="Select an exchange before issuing the API Token code")
    if not credentials.api_token_code:
        credentials.api_token_code = make_customer_code("MOA-API")
        credentials.api_token_issued_at = utcnow()
    db.commit()
    return {
        "api_token_code": credentials.api_token_code,
        "selected_exchange": credentials.selected_exchange,
        "issued_at": credentials.api_token_issued_at.isoformat(),
    }


@app.get("/health")
def health():
    return {"status": "ok", "service": "moamele-payment-api"}



def resolve_order_amount(plan_id: str, purpose: str, capital_amount_usdt: Decimal | None = None) -> Decimal:
    if plan_id not in PLANS:
        raise HTTPException(status_code=400, detail="Unknown subscription plan")
    fixed_fees = {"license_fee": Decimal("40.00"), "api_token_fee": Decimal("70.00")}
    if purpose == "initial_plan":
        if capital_amount_usdt is not None:
            raise HTTPException(status_code=400, detail="Capital amount is only valid for trading_capital")
        return PLANS[plan_id]
    if purpose in fixed_fees:
        if capital_amount_usdt is not None:
            raise HTTPException(status_code=400, detail="Capital amount is not valid for this payment purpose")
        return fixed_fees[purpose]
    if purpose != "trading_capital":
        raise HTTPException(status_code=400, detail="Unknown payment purpose")
    if capital_amount_usdt is None or not capital_amount_usdt.is_finite() or not Decimal("100") <= capital_amount_usdt <= Decimal("1000"):
        raise HTTPException(status_code=400, detail="Trading capital must be between 100 and 1000 USDT")
    if capital_amount_usdt.quantize(Decimal("0.01")) != capital_amount_usdt:
        raise HTTPException(status_code=400, detail="Trading capital supports at most 2 decimal places")
    return capital_amount_usdt


@app.post("/api/payments/orders")
def create_order(payload: CreateOrderRequest, user: dict = Depends(require_telegram_user),
                 db: Session = Depends(get_db)):
    plan_id = payload.plan_id.lower()
    if plan_id not in PLANS:
        raise HTTPException(status_code=400, detail="Unknown subscription plan")

    # Enforce the owner-approved onboarding order on the server, not only in the UI.
    if payload.purpose != "initial_plan":
        initial = db.query(PaymentOrder).filter_by(
            telegram_user_id=user["id"], purpose="initial_plan", status="confirmed"
        ).first()
        if not initial:
            raise HTTPException(status_code=409, detail="Confirm the initial plan payment first")

    if payload.purpose in {"license_fee", "api_token_fee", "trading_capital"}:
        profile = db.get(CustomerProfile, user["id"])
        if not profile:
            raise HTTPException(status_code=409, detail="Complete customer information first")

    if payload.purpose in {"api_token_fee", "trading_capital"}:
        credentials = db.get(CustomerCredential, user["id"])
        if not credentials or not credentials.license_code:
            raise HTTPException(status_code=409, detail="A license must be issued first")
        if not credentials.selected_exchange:
            raise HTTPException(status_code=409, detail="Select an exchange first")

    if payload.purpose == "trading_capital":
        credentials = db.get(CustomerCredential, user["id"])
        if not credentials or not credentials.api_token_code:
            raise HTTPException(status_code=409, detail="The API Token code must be issued first")

    amount = resolve_order_amount(
        plan_id, payload.purpose, payload.capital_amount_usdt
    )
    atomic = int(amount * (Decimal(10) ** settings.bsc_usdt_decimals))
    order = PaymentOrder(
        id=str(uuid4()), telegram_user_id=user["id"], plan_id=plan_id, purpose=payload.purpose, amount_atomic=str(atomic),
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
