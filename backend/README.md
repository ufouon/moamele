# MOAMELE payment backend

Python/FastAPI foundation for the owner-approved fixed-address USDT BEP20 payment flow.

## Implemented

- Authenticated payment-order creation, read and TXID verification endpoints.
- Telegram Mini App initData HMAC validation with an age limit. The bot token is server-only.
- Server-owned plan prices: STARTER 20, PRO 45, ELITE 85 USDT.
- Persistent SQLAlchemy payment-order model; SQLite for local development and PostgreSQL via DATABASE_URL.
- Unique transaction-hash constraint to prevent one TXID being credited to multiple orders.
- Read-only BSC verifier validates chain ID 56, successful receipt, configured token contract, recipient, exact amount and confirmation threshold.
- Ambiguous transfers and amount mismatches are routed to manual review.
- No private keys, signing, or outgoing transfers.

## Run locally

```bash
cd backend
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set TELEGRAM_BOT_TOKEN in this private local file.
python -m app
```

Health check: GET http://localhost:8000/health.

## API

All payment routes require Telegram Web App init data in the X-Telegram-Init-Data header.

- POST /api/payments/orders body: {"plan_id":"starter","purpose":"initial_plan"}
- Fixed onboarding fees: purpose "license_fee" creates a $40 order; purpose "api_token_fee" creates a $70 order.
- Trading capital: purpose "trading_capital" requires capital_amount_usdt between 100 and 1000 inclusive (up to 2 decimals).
- Payment purpose is persisted separately from the selected subscription plan.
- Customer profile API: PUT/GET /api/onboarding/profile. Saving requires a confirmed initial plan payment.
- Exchange selection API: PUT /api/onboarding/exchange; allowed values are toobit, lbank and ourbit.
- Customer code API: GET /api/onboarding/credentials; POST /api/onboarding/license/{order_id}/issue and POST /api/onboarding/api-token/{order_id}/issue. Code issuance requires a confirmed matching fee order and is idempotent per customer.
- License and API Token codes are MOAMELE-issued identifiers, not credentials issued by the selected exchange.
- These endpoints do not yet implement wallet-funded payments, payment-gateway checkout, admin authentication/panel, journey-step orchestration, final trading-wallet credit or subscription activation.
- Existing databases must apply backend/migrations/20261229_add_payment_purpose.sql before using the updated model. PostgreSQL databases must also apply backend/migrations/20261229_amount_atomic_to_varchar.sql; it changes atomic payment amounts to VARCHAR(78) because USDT base-unit values exceed BIGINT. For an existing SQLite database, back it up and rebuild the payment_orders table with amount_atomic as TEXT before upgrading; do not run the PostgreSQL migration on SQLite.
- GET /api/payments/orders/{order_id}
- POST /api/payments/orders/{order_id}/verify body: {"txid":"0x..."}

The API derives amounts from its own plan table. It never trusts a price or Telegram user ID sent in the request body.

## Configuration and security

Copy .env.example to a private .env. Never commit real bot tokens, database passwords or paid RPC credentials. .env is gitignored. Configure PostgreSQL for shared/production use; SQLite is only a local development default.

## Not production-ready yet

- The Mini App frontend is not yet wired to these endpoints.
- Subscription activation and final trading-wallet credit are intentionally not implemented yet; they need transactional, idempotent orchestration after the final funding payment is verified.
- No background worker currently rechecks pending confirmations.
- No authenticated admin/manual-review interface, rate limiting, structured audit log, backup strategy or deployment configuration.
- Payment expiry and late-payment policy needs final operational handling.
- This API must not be exposed publicly until the remaining items and tests are completed.
