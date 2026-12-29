# MOAMELE — Subscription onboarding journey

## Confirmed end-to-end sequence

1. **Initial plan payment:** STARTER $20, PRO $45, or ELITE $85. This payment does not activate the subscription.
2. **Customer information:** collect first name, last name, email, phone number, and any further owner-defined fields. Save to the customer's profile and make it visible in the authorized admin panel. Show a successful-save confirmation, then advance.
3. **License issuance fee:** $40 for first-time subscribers. Offer internal wallet and payment gateway as the two UI methods. The selected method must be supported by a real payment integration before it can be treated as paid.
4. **License code:** after verified payment, show a confirmation and a 30-second waiting screen with an instruction not to leave. Then issue a unique MOAMELE license code, show it to the customer, and save it beside their profile for admin visibility. The delay is a user-facing wait only; it is not proof of any external process.
5. **Exchange selection:** customer chooses exactly one of Toobit, LBank, or Ourbit, then continues.
6. **API Token fee:** $70. Explain that an API Token is used in the MOAMELE onboarding workflow to identify the customer's setup. Offer internal wallet and payment gateway.
7. **API Token code:** after verified payment, show confirmation and a waiting screen. Generate a unique MOAMELE-issued code and show/save it for customer and admin. This code is an internal MOAMELE identifier, not an API key issued by the selected exchange. The operator uses it in their own manual process. Do not claim that an exchange account was created or connected unless separately confirmed by the operator/integration.
8. **Initial trading capital:** customer enters an amount from **$100 through $1,000 inclusive**. Reject values outside the range on both client and server. Offer internal wallet and payment gateway.
9. **Finalization:** only after the final funding payment is verified, create one append-only trading-wallet credit for the full verified amount and activate the selected subscription plan. Make this operation idempotent so retries cannot double-credit or double-activate.

## Payment and account rules

- Each payment stage is a separate payment order with an explicit purpose: initial_plan, license_fee, api_token_fee, or trading_capital.
- Each order's amount is derived and validated by the server. Never trust a client-supplied amount for fixed fees.
- The trading-capital amount is user-selected but must be between 100 and 1,000 USDT inclusive.
- Payment methods are a UI choice only until their real provider integration is implemented. Do not report an unintegrated payment as confirmed.
- Payment confirmation, journey progress, profile data, issued MOAMELE codes, wallet ledger entries, and subscription entitlements are separate records.
- Wallet-funded payments must atomically debit the internal wallet and mark the payment step paid. External payment confirmation must use the configured verifier/provider.
- Do not activate a subscription after the initial plan, license-fee, or API-token payment.
- Final wallet credit and subscription activation must be committed transactionally and idempotently after the final funding payment is verified.
- Keep an audit trail; never silently overwrite financial balances.

## Code generation and waiting screens

- License and API Token codes are generated server-side using cryptographically secure randomness and database uniqueness constraints.
- A 30-second UI countdown is not a security or verification mechanism. If the customer refreshes or reconnects, the backend must return the already-issued code rather than generate another.
- The API Token code is an internal MOAMELE identifier, not an exchange-issued API credential.

## Security and privacy

- Customer profile data is personal information. Only the authenticated customer and authorized admin users may access it.
- Do not expose admin profile endpoints to ordinary Telegram users.
- Validate email and phone input, limit lengths, and avoid storing unnecessary additional personal data.
- Never store exchange passwords, seed phrases, private keys, or exchange API secrets in these profile fields.
- Admin authentication and authorization must be implemented before exposing profile or credential data in an admin panel.

## Implementation status

The SQLAlchemy schema contains persistence primitives for journeys, customer profiles, MOAMELE-issued codes, payment orders, trading-wallet ledger entries, and subscription entitlements. API routes, migrations, frontend screens, payment-method integrations, admin authorization, and end-to-end tests still need implementation and verification.
