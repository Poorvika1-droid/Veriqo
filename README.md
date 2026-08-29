# Veriqo

AI Commerce Trust Network. Autonomous buyers discover a merchant, independently verify product, price, stock, and policies against the live origin, test the purchase journey, repair whatever blocks trust, then settle on Razorpay with a sealed audit trail.

## Flow

AI buyer → Trust verification → AI-commerce test → merchant optimization → buyer approval → Razorpay payment → verified order → audit trail.

The demo merchant **Lumen & Loom** is a real storefront in this app (`/store`). Veriqo fetches those pages and APIs as evidence. The optimizer writes fixes back into that origin (GSTIN, price, stock, returns policy), then the buyer is allowed to pay.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start a buyer run.

## Razorpay

Copy `.env.example` to `.env.local` and add test keys:

```
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

Without keys, payment captures on Veriqo’s demo ledger so the full flow still completes. Webhook endpoint: `POST /api/webhooks/razorpay`.

Reset the seeded merchant (broken on purpose) with `POST /api/reset`.
