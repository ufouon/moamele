# MOAMELE — Master Context & Engineering Guide

> Canonical working context for product, design, and engineering work in this repository.
> Last reviewed: 2026-12-29
> Repository: https://github.com/ufouon/moamele
> Default branch: main

## 1. Purpose and document rules

MOAMELE is a Persian, RTL Telegram Mini App concept for a trading-assistant and subscription platform. This document records the repository state and known product decisions so future work can proceed consistently.

**Source-of-truth hierarchy**
1. Current implementation in the repository describes what exists today.
2. This document describes the intended product direction and known constraints.
3. Older conversations, screenshots, mockups, and comments are context only; they do not override newer approved decisions or code without confirmation.

When implementation and product intent disagree, do not silently choose one. Record the discrepancy and resolve it before implementing consequential behavior.

## 2. Current repository baseline

- Repository: `ufouon/moamele`
- Default branch: `main`
- Frontend: React 18, TypeScript, Vite 6
- UI icons: lucide-react
- Styling: custom CSS
- Current app entry: `src/main.tsx`
- Main application component: `src/App.tsx`
- Main stylesheet: `src/styles.css`
- Product notes: `docs/PRODUCT_SCOPE.md`
- Frontend environment example: `.env.example`
- Deployment workflow: `.github/workflows/deploy.yml`

The package scripts currently include `dev`, `build`, and `preview`. The build script runs `tsc -b && vite build`. The workflow installs Node 20 dependencies, builds, uploads the `dist` artifact, and deploys GitHub Pages on pushes to `main` or manual dispatch.

### Current implementation status

This is a **frontend prototype**, not a production trading or financial service. The README explicitly states that balances, returns, payments, subscriptions, and activity are mock/demo data and that no real exchange, wallet, payment, or trading integration is connected.

Confirmed current limitations:
- No production backend or database.
- No validated user authentication.
- No real internal wallet or authoritative financial ledger.
- No blockchain deposit monitoring or payment confirmation.
- No real withdrawal processing or admin approval workflow.
- No exchange account integration, order execution, or verified trading P&L.
- Client-side state and LocalStorage are used for demo flows.
- Market information is fetched directly from public third-party APIs by the browser.

Never describe demo behavior as a completed real financial operation.

## 3. Product shell and navigation

The product is Persian-first, RTL, dark navy/blue, and designed for a Telegram Mini App. The four bottom navigation areas are:

1. **About** — company introduction, values, and testimonial carousel.
2. **Home** — market overview and market information.
3. **Bot** — trading assistant introduction, plans, subscription status, and user panel.
4. **Account** — personal wallet UI, transaction history, and referral UI.

Keep navigation order and the established RTL experience consistent unless the product owner approves a change.

## 4. Visual and interaction principles

Preserve the established MOAMELE visual language:
- Deep navy / blue foundation, with restrained cyan accents.
- Dark, polished surfaces and subtle glass effects.
- Consistent card radii, borders, spacing, and typography.
- Persian RTL layout; isolate Latin symbols, numbers, tickers, and URLs with appropriate direction handling.
- Responsive mobile-first behavior suitable for Telegram WebView.
- Consistent modal, button, loading, empty, error, and disabled states.

Avoid adding decorative effects merely for novelty. Prioritize clarity, hierarchy, consistency, accessibility, and predictable interactions.

### Safe editing rules

- Make changes only to the requested page or component when the task is page-scoped.
- Do not redesign or rewrite approved pages while working on another page.
- Preserve existing content unless the user explicitly requests content changes.
- Avoid broad CSS refactors during small visual tasks.
- Before changing shared styles, check all selectors/usages that could affect other pages.
- Do not claim a change is deployed until the repository commit and deployment result are verified.

## 5. Page inventory and current behavior

### 5.1 About

Current content sections include:
- Hero / introduction.
- Story.
- Who we are.
- Our approach.
- Vision.
- Values.
- User testimonials.
- Closing brand statement.

Testimonials are currently hard-coded in the frontend and rotate automatically, with touch navigation. They must be treated as prototype content, not verified customer evidence, until consent, provenance, and moderation are established.

### 5.2 Home

Current market UI includes:
- BTC/USD price.
- USDT/Toman price.
- Fear & Greed index.
- Top 24-hour gainers and losers.
- Seven-day BTC price chart using four-hour candles.
- Market Pulse derived from sentiment and BTC 24-hour change.
- Global market cap, 24-hour volume, and BTC dominance.

Current public data sources referenced in `src/App.tsx`:
- Binance market endpoints for BTC ticker and klines, with Binance Vision endpoints used for chart/ticker requests.
- CoinGecko for BTC price, market movers, and global market data.
- CoinPaprika as a fallback for global market overview.
- Alternative.me for Fear & Greed.
- Nerkhara for USDT/Toman.

These are browser-side public requests. Availability, rate limits, CORS, provider definitions, timestamps, and stale-data behavior can vary. The UI should not imply guaranteed real-time freshness. Add visible source/update-time context where appropriate and move aggregation/caching behind a backend in production.

### 5.3 Bot and subscriptions

Current UI includes:
- Trading assistant introduction.
- Subscription status card.
- Plan list and plan detail modal.
- User panel.
- Robot wallet / capital presentation and transfer UI.

Current plan values in `src/App.tsx`:
| Plan | Price in current UI |
|---|---:|
| STARTER | USD 20 |
| PRO | USD 45 |
| ELITE | USD 85 |

The canonical plan prices are STARTER $20, PRO $45, and ELITE $85, confirmed by the product owner and aligned in `docs/PRODUCT_SCOPE.md`.

The plan cards also show daily target, win-rate, and illustrative monthly return figures. These figures are not verified performance. They must not be presented as guaranteed, representative, or evidence of actual trading results. Before public marketing or production release, replace unsupported performance claims with approved, substantiated disclosures or remove them.

The plan detail modal now routes through a one-second loading state to a standalone checkout page. The checkout page routes to a fixed-address BEP20 payment screen with TXID/link input. This is frontend-only; no payment order creation, on-chain verification, or subscription activation is connected yet.

### 5.4 Account, wallet, and referrals

Current UI includes:
- Account wallet balance.
- Deposit and withdrawal entry points.
- Withdrawal request display, detail, and cancellation UI.
- Transaction filters/history placeholder.
- Referral panel and referral reward display.
- Transfer of referral reward to wallet.

Current values and requests are client-side demo state persisted in LocalStorage. They are editable by the client and are not authoritative. The UI must not be connected to real money until all balance changes are server-authoritative and ledger-backed.

The referral concept currently displayed is 20% of referred users' profit. The exact definition of eligible realized net profit, settlement timing, reversals, negative periods, fraud controls, and audit trail remains to be specified.

## 6. Important implementation findings

### 6.1 Concentrated application logic

A substantial amount of state, data fetching, calculations, navigation, and page markup is concentrated in `src/App.tsx`. This is acceptable for an early prototype but will become harder to maintain as functionality grows.

Refactor incrementally when there is a concrete need. Suggested future boundaries:
- `pages/` for page-level composition.
- `features/wallet/`, `features/subscriptions/`, `features/referrals/` for domain UI and logic.
- `components/` for reusable presentation components.
- `services/` for API clients and external data adapters.
- `hooks/`, `types/`, and `utils/` for shared code.

Do not perform a large refactor as part of an unrelated visual request.

### 6.2 Demo trading performance

The current robot performance calculation in `src/App.tsx` deterministically generates positive/negative daily percentages from the subscription start date and plan parameters. It is a simulation, not exchange-derived trading history. The resulting P&L must remain clearly marked as demo or be removed from any production-facing view until verified trade records exist.

### 6.3 LocalStorage and financial state

LocalStorage currently stores demo values such as wallet balance, robot capital, subscription start, referral amounts, and withdrawal requests. Treat all of these as untrusted display/demo state. Never use them for authorization, entitlement, payment settlement, or financial accounting.

### 6.4 CSS organization

The main stylesheet is large and has accumulated page-specific styling. Make targeted changes and inspect selector scope. Gradual extraction and deduplication are preferable to a risky wholesale rewrite.

### 6.5 Testing

The current package build command provides TypeScript and Vite build checks. The current deployment workflow does not define a separate automated unit, integration, or end-to-end test stage. Add tests incrementally, especially for financial domain rules and authentication once backend work begins.

## 7. Product and financial domain rules

Keep these concepts separate:
- Internal wallet ledger balance.
- Trading account capital.
- Trading account equity.
- Realized trading P&L.
- Unrealized trading P&L.
- Transfers from trading account to internal wallet.
- Subscription payments and entitlements.

All real balances must be derived from verified, immutable financial events and trusted integrations, never from client-provided totals.

### Planned deposits and withdrawals

Current owner-approved payment direction:
- USDT on BNB Smart Chain (BEP20) only; TRON and other networks are out of scope.
- One fixed receiving address for all customers: `0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b`.
- Customer submits TXID or BscScan link; backend independently verifies the BEP20 Transfer log, token contract, recipient, amount, successful receipt, confirmation policy, and TXID uniqueness.
- See `docs/BEP20_PAYMENT_FLOW.md` for the detailed API contract and security requirements.
- The commonly used BSC token contract is `0x55d398326f99059fF775485246999027B3197955` (18 decimals); it is commonly labelled Binance-Peg BSC-USD/USDT on BSC and should not be misrepresented as a Tether-listed native BSC USDt contract.
- No extra Telegram deposit notification is required; the owner relies on their wallet notification.
- Credit deposits only after on-chain verification and required confirmations.
- Proposed withdrawal bounds: USD 20 minimum and USD 1,000 maximum.
- Withdrawals require admin review and explicit paid/rejected outcomes with rejection reasons.
- Wallet-funded subscription purchase is planned.

These are planned requirements, not implemented capabilities. Network/token support, custody model, confirmation thresholds, compliance obligations, and operational procedures must be validated before launch.

### Ledger requirements for production

- Use append-only ledger entries; never silently overwrite balances.
- Enforce idempotency for payment callbacks, blockchain events, and user actions.
- Use database transactions and concurrency-safe balance updates.
- Record actor, source, timestamp, amount, asset, status, and references.
- Reconcile provider/on-chain records against internal ledger entries.
- Keep an auditable admin adjustment trail.
- Separate pending, available, reserved, and settled amounts where needed.
- Define reversal and dispute handling before enabling withdrawals.

## 8. Proposed technical direction (not yet implemented)

The existing README proposes FastAPI, PostgreSQL, and Docker + Nginx. The broader working direction is:

- Backend API: Python + FastAPI.
- Database: PostgreSQL.
- ORM/migrations: SQLAlchemy + Alembic.
- Cache/background coordination: Redis, with an explicit worker strategy.
- Frontend: current React + TypeScript + Vite app.
- Telegram integration: validate Telegram Mini App init data on the server; never trust client identity claims.
- Deployment: Docker Compose initially, behind Nginx or an equivalent reverse proxy.
- Market data: server-side adapters/cache for public providers.
- Secrets: server environment/secret manager only; never expose private keys in Vite `VITE_*` variables.

This is a proposed direction, not a claim that these services already exist. The `.env.example` currently contains only a public frontend API base URL example.

### Suggested backend domains

- Identity and Telegram authentication.
- Users and profiles.
- Plans, subscriptions, entitlements.
- Wallets and ledger.
- Deposits and blockchain monitoring.
- Withdrawals and admin review.
- Trading accounts and exchange connectivity.
- Orders, fills, positions, and P&L.
- Referrals and reward settlement.
- Notifications.
- Admin operations and audit logs.

## 9. Security and release gates

Before real users or funds:
- Server-validate Telegram init data and enforce freshness/replay protection.
- Implement authorization on every protected endpoint.
- Keep secrets, exchange credentials, and signing keys off the frontend.
- Use least-privilege credentials and key rotation.
- Add request validation, rate limits, abuse protection, and audit logging.
- Protect admin routes with strong authentication and explicit permissions.
- Add database backups and restore drills.
- Monitor API errors, payment events, queue failures, and reconciliation mismatches.
- Test duplicate callbacks, delayed confirmations, concurrent withdrawals, insufficient funds, and partial failures.
- Review applicable legal, regulatory, consumer-protection, and financial-promotion requirements for target markets.
- Never promise returns or publish fabricated performance, testimonials, trades, or payment confirmations.

## 10. Recommended delivery sequence

1. **Frontend completion and consistency** — finish page-scoped UI work, fix dead-end interactions, unify design states, and preserve approved pages.
2. **Backend foundation** — establish API project, configuration, database migrations, health checks, logging, and validated Telegram authentication.
3. **Subscription domain** — centralize plan catalog and prices, define entitlement lifecycle, and implement server-authoritative subscription state.
4. **Financial ledger** — implement wallet accounts, immutable entries, idempotency, reconciliation, and admin audit trail before real deposits/withdrawals.
5. **Payment integrations** — implement and test supported networks and operational controls.
6. **Trading integration** — only after exchange selection, custody/credential model, risk rules, and compliance/security review are approved.
7. **Production readiness** — automated tests, monitoring, backups, incident procedures, staged rollout, and verified deployment.

## 11. Open decisions / blockers

Resolve these before the relevant implementation:
- Canonical subscription prices: current UI $20 / $45 / $85 vs product scope $20 / $50 / $100.
- Exact plan entitlements and subscription expiry/renewal behavior.
- Whether performance percentages and win-rate figures will be removed, revised, or substantiated.
- Exact referral reward basis and settlement rules.
- Custody model and who controls deposit/withdrawal signing keys.
- Confirmation threshold and RPC provider details; verify customer withdrawal support for the selected Binance-Peg BSC-USD token contract.
- Withdrawal review policy, processing times, and rejection/appeal behavior.
- Exchange providers, account model, API permissions, and trading-risk constraints.
- Admin authentication and role model.
- Target launch jurisdictions and compliance requirements.
- Production domain, hosting, backup, monitoring, and incident ownership.

## 12. Working agreement for future changes

For each task:
1. Inspect the current implementation and relevant history before editing.
2. Identify the exact files and scope.
3. Preserve unrelated approved work.
4. Implement the smallest coherent change.
5. Run the available build/tests when possible.
6. Review the diff for unintended changes.
7. Report exact files changed, behavior changed, checks run, and anything not verified.

Do not invent completion, test, deployment, or integration status. If a capability is a mock, label it as a mock. If a decision is unresolved, keep it in the blocker list.

---

**Baseline reminder:** MOAMELE currently has a substantial frontend prototype and public market-data display, but no production backend, real wallet, payment settlement, exchange connection, or verified trading execution.


## Fixed-address BEP20 payment implementation update (2026-12-29)

- Owner confirmed one shared receiving address for all users: `0x3C9bc9562E49E50946AC7e5488f48C1612E4AC8b`.
- Payment rail: USDT on BNB Smart Chain mainnet (BEP20) only.
- Frontend payment page presents the fixed address, plan amount, copy action, and TXID/BscScan URL input. It must not claim verification while no API is connected.
- Added read-only BSC verifier foundation: `backend/app/payment_verifier.py`. It validates BSC chain ID 56, successful transaction receipt, exact configured token contract, Transfer recipient, exact expected amount, and configurable confirmation count. Ambiguous multiple matching transfers are sent to manual review.
- Backend dependencies and configuration example are in `backend/requirements.txt` and `backend/.env.example`.
- This is not a production payment integration yet. Missing: authenticated FastAPI endpoints, persistent payment orders, unique TXID database constraint, Telegram Mini App init-data validation, idempotent subscription activation, reconciliation worker, and deployment.
- No private keys are required for incoming-payment verification. Do not add wallet signing or private-key material to this payment flow.


## Backend payment API progress (2026-12-29)

- Repository remains the working source of truth on GitHub; do not deploy or move to an external server until the owner says the project is final.
- Added FastAPI routes for creating, reading, and submitting verification for payment orders.
- Telegram Mini App init-data is validated server-side with the bot token; missing token disables protected endpoints.
- Server-owned plan prices are STARTER $20, PRO $45, ELITE $85. User-supplied amounts are not accepted.
- Added SQLAlchemy payment-order persistence, SQLite local default and PostgreSQL URL support, plus a unique transaction-hash constraint.
- Added GitHub Actions backend test workflow and initial transaction hash parsing tests. CI pass has not yet been confirmed.
- Expired orders are blocked from automatic settlement and routed to support/manual review.
- Still outstanding before production: frontend API integration, subscription/entitlement model and idempotent activation, background confirmation polling, manual-review/admin workflow, rate limiting, audit logs, migrations, backup plan, CI verification and production deployment.
