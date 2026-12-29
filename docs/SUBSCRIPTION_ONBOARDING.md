# MOAMELE — Subscription onboarding journey

## Purpose

MOAMELE subscription onboarding is a multi-step process. The first plan payment is only an entry/initial-payment milestone. It does **not** activate the subscription and must never be treated as proof that onboarding is complete.

## Confirmed product rule

- The user selects a plan and completes the initial payment associated with that plan.
- Once that initial payment is verified, the user proceeds into subsequent onboarding stages.
- Further information and potentially further payments are required in later stages. Their exact content, order, validation, pricing, and completion rules have not yet been supplied by the product owner.
- Subscription activation is deferred until every required stage and all applicable checks have been completed.
- The system must not invent missing stages or assume that a verified initial payment grants any subscription entitlement.

## Domain separation

Keep these records and states independent:

1. **Payment order** — an individual payment request and its on-chain verification lifecycle.
2. **Subscription journey** — one user's progress through the complete onboarding process for a selected plan.
3. **Journey step** — a configurable milestone within that journey. It may collect information, reference a payment order, or represent another owner-defined requirement.
4. **Subscription entitlement** — the actual active subscription. It is not created or activated merely because a payment order is confirmed.

A verified payment may satisfy a payment-related journey step, but it does not automatically complete the journey.

## Initial data model foundation

The backend now has generic persistence structures for:
- A journey linked to Telegram user ID and plan ID.
- Journey-level lifecycle state and current step key.
- Ordered journey steps with stable keys, required/optional flag, status, JSON data, completion timestamps, and optional reference to a payment order.

These are storage primitives only. No concrete later-stage definitions, API transitions, user-facing screens, or activation behavior are implemented yet.

## Lifecycle guardrails

- Do not set a journey to completed while any required step is incomplete.
- Do not activate a subscription from payment verification code.
- Do not treat client-submitted step data as verified until server-side validation has been defined.
- Keep payment amounts and payment verification server-authoritative.
- Make step completion and any future entitlement creation idempotent and auditable.
- Preserve incomplete journeys so the user can resume later.
- Manual review or failed payments must not silently advance the journey.

## Owner decisions still required

The product owner will provide:
- Exact sequence and names of all stages after the initial payment.
- Information required from the user at each stage and its validation rules.
- Whether each later stage requires a payment, the exact amount, currency, and accepted payment method.
- Conditions for passing, retrying, pausing, or manually reviewing each stage.
- Final conditions for subscription activation and entitlement duration/renewal.

Until those details are confirmed, the system must preserve flexibility and must not guess.
