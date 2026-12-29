# MOAMELE

Telegram Mini App prototype for a trading-bot subscription platform.

## Status

Frontend prototype. Balances, returns, subscriptions, and activity remain mock/demo data. A read-only BSC USDT transfer-verifier foundation now exists under `backend/`, but authenticated payment APIs, order persistence, and subscription settlement are not connected. Do not treat the current payment UI as production-ready.

## Planned stack

- Frontend: React + TypeScript + Vite
- Backend: Python + FastAPI (payment verifier foundation started)
- Database (next phase): PostgreSQL
- Deployment: Docker + Nginx

## Run locally

```bash
npm install
npm run dev
```

## Product areas

- About and customer testimonials
- Home (placeholder)
- Trading bot plans and onboarding placeholder
- User account, wallet, deposits, withdrawals, and activity
- Admin dashboard foundation (next phase)

Never use demo values as real financial information.
