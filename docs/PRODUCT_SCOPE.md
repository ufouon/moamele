# MOAMELE — Initial Product Scope

## Product shell
A Persian, RTL, dark navy/blue Telegram Mini App prototype with four bottom navigation tabs, ordered right-to-left:
1. About — company introduction and customer testimonial carousel.
2. Home — intentionally reserved for later.
3. Bot — service introduction, subscription plans, and activation journey placeholder.
4. Account — wallet overview, subscription status, transaction history placeholder, and referrals.

## Subscription plan display
- STARTER — $20
- PRO — $45
- ELITE — $85

The displayed daily percentages and monthly compound figures are illustrative mathematical scenarios only. They are not promised or guaranteed returns. Actual trading performance can be positive or negative. Monthly figures use 30 days of compounding at the stated daily range and exclude fees, losing days, slippage, and other real-world effects.

## User account and wallet concepts
The product must keep these concepts separate:
- Internal wallet ledger balance.
- Trading account capital and equity.
- Realized and unrealized trading P&L.
- Transfers from the trading account to the internal wallet.

All real balances must eventually be derived from verified transactions and trusted exchange/payment integrations, not editable client-side values.

## Payment and withdrawals (planned)
- Payment rail approved for the current launch: USDT on BNB Smart Chain (BEP20) only. TRON and other networks are out of scope unless the product owner changes this decision.
- Use one fixed public receiving address for all customers: `0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b`.
- Customers submit a transaction hash (TXID) or BscScan link. The backend must independently verify the BEP20 Transfer log, exact token contract, destination, amount, successful receipt, confirmation policy, and TXID uniqueness before crediting payment.
- Deposits should be credited only after on-chain verification and required confirmations. See `docs/BEP20_PAYMENT_FLOW.md`.
- Withdrawal requests: proposed limits $20 minimum and $1,000 maximum; admin review and explicit paid/rejected status with rejection reason.
- Wallet subscription payment is planned. Insufficient balance should prompt the user to top up.

## Multi-step subscription onboarding (owner-confirmed)

- A plan's initial payment (STARTER $20, PRO $45, ELITE $85) is only the first milestone in a longer onboarding journey.
- Verifying the initial payment does not activate the subscription or grant subscription entitlements.
- The user must proceed through additional owner-defined information-collection and payment stages.
- Exact later stages, their order, data requirements, fees, validation, and final activation conditions will be supplied by the product owner; do not infer or hardcode them.
- Payment orders, onboarding journey progress, and active subscription entitlements must be separate domain records and states.
- Subscription activation is deferred until all required stages and checks are complete.

See `docs/SUBSCRIPTION_ONBOARDING.md` for the domain guardrails.

## Trading and activation (not implemented)
- User chooses one of three exchanges during onboarding.
- Exchange accounts, deposits, orders, P&L and subscription activation require real integrations and compliance/security review.
- Do not claim an exchange account was created unless the exchange confirms it.
- Do not fabricate trades, returns, wallet balances, testimonials, or payment confirmations.

## Confirmed multi-step subscription onboarding

The full owner-confirmed sequence and implementation guardrails are documented in [SUBSCRIPTION_ONBOARDING.md](SUBSCRIPTION_ONBOARDING.md):

1. Initial plan payment: STARTER $20, PRO $45, ELITE $85; not activation.
2. Collect and save customer name, surname, email, phone and approved additional details.
3. First-time license issuance fee: $40.
4. After confirmation, show a 30-second waiting screen, then issue a unique MOAMELE license code for customer/admin visibility.
5. Select Toobit, LBank or Ourbit.
6. API Token fee: $70.
7. After confirmation, show a waiting screen and issue a unique internal MOAMELE API Token code. This is not an exchange-issued API credential.
8. Select trading capital from $100 to $1,000 inclusive.
9. After final payment verification, credit the full amount to the customer's trading-wallet ledger and activate the chosen subscription.

The user-facing 30-second delay is presentation only. It must not be used as evidence of external exchange setup or payment confirmation. Wallet and payment-gateway choices must not be represented as operational until their integrations exist.

## Referral (planned)
The requested referral concept is 20% of the referred user's profit. The exact definition of eligible realized net profit, settlement timing, reversals, negative periods, and audit trail must be specified before implementation.

## Admin (planned)
Single Super Admin initially. Planned controls include user lookup, subscription management, manual activation, withdrawal approval/rejection, testimonial moderation, and auditable wallet adjustments. Financial adjustments must be ledger entries, never silent balance overwrites.

## Prototype limitations
This repository currently contains a frontend-only prototype. It uses mock/empty values and local UI state. It has no production backend, database, authentication validation, blockchain monitoring, exchange integration, real wallet, or real trading execution.
