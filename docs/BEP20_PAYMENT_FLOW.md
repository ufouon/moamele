# MOAMELE — Fixed-address USDT BEP20 Payment Specification

## Owner-approved payment decisions

- Payment asset: USDT on BNB Smart Chain (BEP20) only.
- Payment destination (public receiving address): `0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b`.
- One fixed receiving address is shared by all customers.
- Customers submit the transaction hash (TXID) or a BscScan transaction URL after sending payment.
- No third-party checkout gateway is required for this flow.
- No extra Telegram deposit notification is required; the owner relies on their wallet's native incoming-transfer notification.
- Subscription prices are the current product values: STARTER $20, PRO $45, ELITE $85.
- Payment page must not claim a payment is verified until the backend independently verifies the on-chain transfer.

## BNB Smart Chain configuration

- Network: BNB Smart Chain mainnet.
- Chain ID: `56` (hex `0x38`).
- Explorer: `https://bscscan.com`.
- Commonly used BEP20 USDT / Binance-Peg BSC-USD contract:
  `0x55d398326f99059fF775485246999027B3197955`.
- This BSC token uses 18 decimals.
- Important issuer distinction: the BSC token at this address is commonly displayed by wallets and exchanges as USDT (BEP20), but it is a Binance-Peg representation (also labelled BSC-USD), not a USDt contract currently listed by Tether on its supported-protocols page. The product owner must ensure the sending exchange/wallet supports this exact BSC asset before launch.

## Customer payment journey

1. The authenticated customer selects a plan.
2. Backend creates a payment order using the server-side plan price; never trust a price submitted by the browser.
3. Frontend displays the fixed receiving address, exact USDT amount, BSC/BEP20 network warning, and copy-address action.
4. Customer sends the exact amount and submits a TXID or BscScan URL.
5. Backend parses the hash, fetches the transaction and receipt from a trusted BSC RPC/provider, and validates the transfer.
6. Payment enters a pending state until the configured confirmation/finality policy is satisfied.
7. Backend marks the payment confirmed exactly once and activates the matching subscription exactly once.
8. Frontend polls or requests order status and displays confirmed / pending / rejected / needs-review state.

## Required on-chain validation

A submitted TXID is only a lookup hint; it is not proof by itself. Backend must verify all of the following from BSC chain data:

- Transaction exists on BNB Smart Chain mainnet.
- Receipt exists and has successful status.
- A Transfer event is emitted by the exact configured token contract above.
- Transfer recipient equals the configured receiving address (case-insensitive address comparison after checksum validation).
- Transfer amount equals the order's expected amount after applying the token's 18 decimals.
- Transfer has not already been associated with another order.
- Transfer has reached the configured confirmation/finality threshold.
- Transaction is not already credited, reversed, or otherwise consumed by another payment record.

Do not accept a matching transaction merely because its input data or a screenshot says USDT. Parse the actual ERC-20/BEP-20 Transfer log.

## Fixed-address concurrency and order matching

A single fixed receiving address can support multiple users, but it creates a matching problem when customers pay the same amount close together. The submitted TXID resolves this if every order has a unique server-side order ID and each TXID is unique. The backend must enforce a database uniqueness constraint on the normalized transaction hash.

If a transfer amount does not match the order, it must not activate a subscription automatically. Mark it for manual review. Define explicit policies for underpayment, overpayment, late payment, wrong token, wrong network, and duplicate TXID before production launch.

## API contract (backend to implement)

### `POST /api/payments/orders`

Authenticated request:
```json
{ "plan_id": "starter" }
```

Server derives the price from the canonical plan table and returns:
```json
{
  "order_id": "server-generated-id",
  "plan_id": "starter",
  "amount_usdt": "20.00",
  "network": "BEP20",
  "chain_id": 56,
  "token_contract": "0x55d398326f99059fF775485246999027B3197955",
  "receiving_address": "0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b",
  "status": "awaiting_payment",
  "expires_at": "ISO-8601 timestamp"
}
```

### `POST /api/payments/orders/{order_id}/verify`

Authenticated request:
```json
{ "txid": "0x..." }
```

The backend validates the hash and logs. It returns a state such as `pending_confirmations`, `confirmed`, `rejected`, or `manual_review`. A successful HTTP response must not be interpreted as a confirmed payment unless the returned status is explicitly `confirmed`.

### `GET /api/payments/orders/{order_id}`

Returns the authoritative order/payment status for frontend polling.

## Database requirements

Suggested payment order fields:
- `id`, `user_id`, `plan_id`, `amount_atomic`, `token_contract`, `chain_id`, `receiving_address`
- `status`, `expires_at`, `created_at`, `updated_at`
- `tx_hash` (nullable, normalized, unique when present)
- `block_number`, `confirmations`, `verified_at`, `failure_reason`

Subscription activation must be an idempotent backend transaction linked to the confirmed payment order. Frontend localStorage must never be treated as proof of payment or source of truth for subscriptions or balances.

## Current implementation status

- Frontend payment page: added in `src/App.tsx` with the fixed receiving address, selected plan amount, copy-address control, and TXID/link input.
- Frontend styles: added in `src/styles.css`.
- Verification button currently calls the configured API endpoint if present and otherwise displays a clear message that the backend verification service is not connected. It does not fake success or activate a subscription.
- Backend verifier foundation added at `backend/app/payment_verifier.py`. It performs read-only BSC RPC checks for chain ID, successful receipt, exact token contract, Transfer recipient, amount, and configurable confirmation count. Ambiguous multiple matching transfers are sent to manual review.
- Backend foundation now includes authenticated FastAPI order creation/read/verification routes, Telegram Mini App init-data HMAC validation, server-owned plan prices ($20/$45/$85), SQLAlchemy persistence (SQLite local default; PostgreSQL configurable), and a unique transaction-hash constraint.
- Added backend hash-validation tests and a GitHub Actions workflow. CI has not yet been observed passing.
- Expired orders are not automatically settled; late submissions are routed to support/manual review.
- Still not implemented: frontend-to-API integration, subscription activation and entitlement persistence, background confirmation reconciliation, manual-review/admin interface, rate limiting/audit operations, production database setup, and deployment. The API is not production-ready.

## Security and operational requirements

- Never place private keys, seed phrases, RPC provider secrets, or admin credentials in frontend code or `VITE_*` variables.
- The receiving address is public and may be shown in the frontend.
- Verify Telegram Mini App init data on the backend before creating or verifying orders.
- Use a reliable BSC RPC provider with retry, timeout, and rate-limit handling; do not rely on a browser-side RPC call for payment verification.
- Log every verification attempt and state transition.
- Never mark an order paid based on a client-supplied amount, screenshot, wallet notification, or unverified explorer URL.
- Keep payment verification and subscription activation idempotent.
