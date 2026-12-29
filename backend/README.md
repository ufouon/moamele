# MOAMELE payment backend foundation

This directory contains the first server-side component for fixed-address USDT payments on BNB Smart Chain.

## Current scope

- Read-only BSC RPC verifier for submitted transaction hashes or BscScan transaction links.
- Confirms chain ID 56, successful receipt, exact token contract, Transfer event, destination address, exact order amount, and confirmation threshold.
- Does not hold keys, sign transactions, move funds, or send notifications.
- Does not create payment orders or activate subscriptions yet.

## Configuration

Copy `.env.example` to a private server-side `.env`. Never expose this file to Vite or commit real RPC credentials. Install dependencies with:

```bash
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
```

The current verifier is a library component; API routes must only be added together with authenticated Telegram Mini App identity validation, persistent order storage, and a unique database constraint on normalized transaction hashes. Do not expose a public endpoint that accepts a client-supplied amount or user ID as authoritative.

## Critical payment matching rule

Because every customer pays the same fixed address, the customer-submitted TXID is used to associate a transfer with an order. The database must enforce one-time TXID consumption, and a transfer can only settle one order. Wrong amount, multiple matching Transfer logs, late payments, and duplicate submissions must be sent to a safe manual-review state rather than credited automatically.
