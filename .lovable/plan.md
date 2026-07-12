# Wire PanManagerAI gateway to panme.shop domain

Integration is already in place. This adds the `redirect_url` field to the create-order call so the hosted payment page returns users back to the wallet, and confirms the URLs you configure in the PanManagerAI dashboard.

## URLs to configure in PanManagerAI dashboard

- **Webhook URL** (Settings → Webhook):
  `https://panme.shop/api/public/webhooks/panmanager`

- **Redirect URL** (sent per-order in the create request, no dashboard config needed):
  `https://panme.shop/dashboard/wallet?topup=success&mid=<merchant_order_id>`

## Single code change

### `src/lib/topup.functions.ts` — `createTopup` handler
Add `redirect_url` to the POST body sent to `/service-api/v1/upi-gateway/qr/create`:

```ts
body: JSON.stringify({
  client_txn_id: merchantOrderId,
  amount: String(data.amount),
  customer_name: customerName,
  customer_mobile: customerMobile,
  udf1: userId,
  redirect_url: `https://panme.shop/dashboard/wallet?topup=success&mid=${merchantOrderId}`,
}),
```

That's it — no other files change. The wallet page already reads `?mid=` from the URL and calls `verifyTopup`, which re-checks the gateway status and credits the wallet through the existing idempotent RPC (one credit per order, only on gateway-confirmed PAID). Webhook path `/api/public/webhooks/panmanager` is already implemented and does the same verify-then-credit flow.

## What stays exactly the same
- Wallet credit / dedup / refund logic (unchanged RPCs).
- Webhook handler, verify handler, UI, admin logs, PAN finder — all untouched.
- No DB migration, no new secrets.
