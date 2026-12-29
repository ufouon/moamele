from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, Numeric, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class PaymentOrder(Base):
    """One independently verified payment; confirmation does not itself grant entitlements."""
    __tablename__ = "payment_orders"
    __table_args__ = (UniqueConstraint("tx_hash", name="uq_payment_orders_tx_hash"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    telegram_user_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    plan_id: Mapped[str] = mapped_column(String(20), nullable=False)
    purpose: Mapped[str] = mapped_column(String(32), default="initial_plan", nullable=False, index=True)
    amount_atomic: Mapped[str] = mapped_column(String(78), nullable=False)
    chain_id: Mapped[int] = mapped_column(Integer, nullable=False)
    token_contract: Mapped[str] = mapped_column(String(42), nullable=False)
    receiving_address: Mapped[str] = mapped_column(String(42), nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="awaiting_payment", nullable=False, index=True)
    tx_hash: Mapped[str | None] = mapped_column(String(66), nullable=True)
    block_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    confirmations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    failure_reason: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SubscriptionJourney(Base):
    """A multi-step onboarding journey; completing a payment never activates a subscription."""
    __tablename__ = "subscription_journeys"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    telegram_user_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    plan_id: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="in_progress", nullable=False, index=True)
    current_step_key: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    steps: Mapped[list["SubscriptionJourneyStep"]] = relationship(
        back_populates="journey", cascade="all, delete-orphan", order_by="SubscriptionJourneyStep.position"
    )


class SubscriptionJourneyStep(Base):
    __tablename__ = "subscription_journey_steps"
    __table_args__ = (
        UniqueConstraint("journey_id", "step_key", name="uq_journey_step_key"),
        UniqueConstraint("journey_id", "position", name="uq_journey_step_position"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    journey_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("subscription_journeys.id", ondelete="CASCADE"), index=True, nullable=False
    )
    step_key: Mapped[str] = mapped_column(String(64), nullable=False)
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False, index=True)
    required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    related_payment_order_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("payment_orders.id"), nullable=True
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)
    journey: Mapped["SubscriptionJourney"] = relationship(back_populates="steps")


class CustomerProfile(Base):
    """Customer-provided contact details, visible to authorized admin tooling only."""
    __tablename__ = "customer_profiles"

    telegram_user_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(254), nullable=False, index=True)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    additional_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class CustomerCredential(Base):
    """MOAMELE-issued display identifiers; these are not exchange API credentials."""
    __tablename__ = "customer_credentials"
    __table_args__ = (
        UniqueConstraint("license_code", name="uq_customer_license_code"),
        UniqueConstraint("api_token_code", name="uq_customer_api_token_code"),
    )

    telegram_user_id: Mapped[int] = mapped_column(Integer, primary_key=True)
    license_code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    api_token_code: Mapped[str | None] = mapped_column(String(64), nullable=True)
    selected_exchange: Mapped[str | None] = mapped_column(String(24), nullable=True)
    license_issued_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    api_token_issued_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class TradingWalletLedgerEntry(Base):
    """Append-only ledger for customer trading-wallet funding."""
    __tablename__ = "trading_wallet_ledger"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    telegram_user_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    payment_order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("payment_orders.id"), unique=True, nullable=False
    )
    amount_usdt: Mapped[float] = mapped_column(Numeric(20, 8), nullable=False)
    entry_type: Mapped[str] = mapped_column(String(16), default="credit", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class SubscriptionEntitlement(Base):
    """Actual subscription access, created only after all onboarding requirements pass."""
    __tablename__ = "subscription_entitlements"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    telegram_user_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    journey_id: Mapped[str] = mapped_column(String(36), ForeignKey("subscription_journeys.id"), unique=True, nullable=False)
    plan_id: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False, index=True)
    activated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
