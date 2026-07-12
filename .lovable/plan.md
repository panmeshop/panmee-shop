# Swap payment gateway: AutoUPI → PanManagerAI UPI Gateway

Only the gateway integration changes. Wallet credit logic, idempotency (one credit per top-up), refund flow, DB schema, RPCs, UI, min top-up, admin logs — all untouched.

## Credentials
`PANMANAGER_API_KEY` and `PANMANAGER_API_SECRET` are already saved. No new secrets needed.

## Files changed

### 1. `src/lib/topup.functions.ts` (rewrite gateway calls only)
- `prepareTopup` → **remove** (was for AutoUPI popup SDK; new gateway is redirect-only).
- `createTopup`:
  - Insert `wallet_topups` row (status `pending`) — unchanged.
  - POST `https://www.panmanagerai.in/service-api/v1/upi-gateway/qr/create` with headers `x-api-key`, `x-api-secret` and body `{ client_txn_id: merchantOrderId, amount, customer_name, customer_mobile, udf1: user_id }`.
  - On success: update row with `gateway_order_id = data.order_id`, `payment_url = data.payment_url`. Return `{ merchantOrderId, paymentUrl, orderId, payableAmount }` (same shape wallet page expects for redirect).
  - On failure: mark row `failed`, throw.
- `verifyTopup`:
  - GET `https://www.panmanagerai.in/service-api/v1/upi-gateway/qr/status` with same headers and query `client_txn_id`, `txn_date` (dd-mm-yyyy from row's `created_at`).
  - Map: `PAID` → call existing `wallet_topup_credit` RPC (unchanged, keeps idempotency + one credit only). `FAILED`/`EXPIRED`/`CLOSED` → `wallet_topup_mark_status`. Others → return current status.

### 2. `src/routes/api/public/webhooks/panmanager.ts` (new)
- Accepts `application/x-www-form-urlencoded` per docs.
- Parses fields: `client_txn_id`, `status` (`success`/`failure`), `id` (order_id), `amount`, `upi_txn_id`, `txnAt`.
- **Security**: gateway doesn't document HMAC signatures. Verify by re-calling status API server-side with the received `client_txn_id` before crediting (trust gateway response, not webhook body). This preserves "credit only after gateway-confirmed success".
- On confirmed `PAID`: call `wallet_topup_credit` (idempotent — double webhooks safely ignored).
- On `FAILED`/`EXPIRED`: call `wallet_topup_mark_status`.
- Returns `200 ok`.

### 3. `src/routes/_authenticated/dashboard.wallet.tsx` (minimal)
- Remove AutoUPI popup SDK code path if present; use plain `window.location.href = paymentUrl` redirect (already supported as fallback).
- `?topup=success&mid=…` return handler stays as-is (calls `verifyTopup`).

### 4. `src/routes/api/public/webhooks/autoupi.ts` — **left in place, untouched** (harmless if still receiving stale events).

## What stays exactly the same
- `wallet_topups`, `wallets`, `wallet_transactions` tables.
- `wallet_topup_credit` RPC (dedup by `ref_txn_id`, one credit per order).
- `wallet_topup_mark_status` RPC.
- Min top-up enforcement, amount validation, `merchantOrderId` generation.
- Wallet UI, admin, logs, PAN debit/refund flows.
- No DB migration.

## Setup you'll do in PanManagerAI dashboard
- Configure Webhook URL: `https://panmee-shop.lovable.app/api/public/webhooks/panmanager`
- Ensure a UPI merchant is connected (else create-order fails per docs).

## Confirmation
Only 3 files touched (1 rewrite, 1 new, 1 tiny UI redirect tweak). No schema changes, no changes to credit/refund/dedup logic, no changes to admin logs, PAN finder, or anything else.
