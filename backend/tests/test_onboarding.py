from datetime import timedelta

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base
from app.main import (
    ExchangeRequest,
    issue_api_token_code,
    issue_license_code,
    save_selected_exchange,
)
from app.models import CustomerCredential, CustomerProfile, PaymentOrder, utcnow


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(engine)
        engine.dispose()


USER = {"id": 123456}


def add_profile(db):
    db.add(CustomerProfile(
        telegram_user_id=USER["id"],
        first_name="Test",
        last_name="Customer",
        email="test@example.com",
        phone="+10000000000",
    ))
    db.commit()


def add_confirmed_order(db, order_id, purpose):
    db.add(PaymentOrder(
        id=order_id,
        telegram_user_id=USER["id"],
        plan_id="starter",
        purpose=purpose,
        amount_atomic=str(40 * 10**18 if purpose == "license_fee" else 70 * 10**18),
        chain_id=56,
        token_contract="0x" + "1" * 40,
        receiving_address="0x" + "2" * 40,
        status="confirmed",
        expires_at=utcnow() + timedelta(hours=1),
    ))
    db.commit()


def test_exchange_cannot_be_selected_before_license(db):
    add_profile(db)
    with pytest.raises(HTTPException) as exc:
        save_selected_exchange(ExchangeRequest(exchange="toobit"), USER, db)
    assert exc.value.status_code == 409


def test_license_cannot_be_issued_before_customer_profile(db):
    add_confirmed_order(db, "license-order", "license_fee")
    with pytest.raises(HTTPException) as exc:
        issue_license_code("license-order", USER, db)
    assert exc.value.status_code == 409


def test_api_token_cannot_be_issued_before_license(db):
    add_profile(db)
    add_confirmed_order(db, "api-order", "api_token_fee")
    db.add(CustomerCredential(telegram_user_id=USER["id"], selected_exchange="toobit"))
    db.commit()
    with pytest.raises(HTTPException) as exc:
        issue_api_token_code("api-order", USER, db)
    assert exc.value.status_code == 409


def test_onboarding_order_allows_license_exchange_and_api_token(db):
    add_profile(db)
    add_confirmed_order(db, "license-order", "license_fee")
    license = issue_license_code("license-order", USER, db)
    assert license["license_code"].startswith("MOA-LIC-")

    saved = save_selected_exchange(ExchangeRequest(exchange="toobit"), USER, db)
    assert saved["exchange"] == "toobit"

    add_confirmed_order(db, "api-order", "api_token_fee")
    token = issue_api_token_code("api-order", USER, db)
    assert token["api_token_code"].startswith("MOA-API-")
    assert token["selected_exchange"] == "toobit"

    # Repeated issue calls return the same persisted identifiers.
    assert issue_license_code("license-order", USER, db)["license_code"] == license["license_code"]
    assert issue_api_token_code("api-order", USER, db)["api_token_code"] == token["api_token_code"]
