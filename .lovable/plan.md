# Fix `payment_gateway_error_403` on Add Money

## What the docs actually say

The PanManagerAI UPI Gateway docs you pasted describe:

- **Auth:** every API request needs `x-api-key` + `x-api-secret` headers. ✅ already wired.
- **Webhook body:** `application/x-www-form-urlencoded` with fields like `client_txn_id`, `status` (`success`/`failure`), `upi_txn_id`, etc. ✅ our handler already parses this.
- **No webhook signature / no shared webhook secret** is documented. There is nothing to HMAC-verify. Our handler already does the correct thing: on every webhook it re-calls the gateway's `qr/status` endpoint with the merchant API keys and trusts that response, not the raw webhook body. That is the strongest verification available for this provider.

So **no signature-verification code is needed**, and no extra secret needs to be added.

## Why 403 is still happening

The dev-server log from the last failed Add Money showed the gateway response was:

```
{"status":false,"message":"API client configuration incomplete","missingFields":["webhookUrl"]}
```

You said the Webhook URL is saved now but Add Money still 403s. Two likely causes remain, both configured in the PanManagerAI dashboard (not in code):

1. **Webhook URL saved on a different API Client** than the one whose `x-api-key`/`x-api-secret` we're using. Each API Client in PanManagerAI has its own webhook slot.
2. **No UPI merchant account connected.** The docs explicitly say: *"If no merchant is connected, this request will fail."* This also returns a non-2xx create response.

## Plan

### 1. Improve error surfacing (code)

In `src/lib/topup.functions.ts`, when the gateway returns a non-OK response, include the gateway's `message` / `missingFields` in the thrown error so the toast in the UI tells you exactly what's wrong instead of the opaque `payment_gateway_error_403`. Also log the exact request URL, response status, and body to server logs for later inspection.

No change to business logic, no new secrets, no new files.

### 2. Dashboard checklist (you)

In the PanManagerAI dashboard, on the **same API Client** whose key/secret are stored as `PANMANAGER_API_KEY` / `PANMANAGER_API_SECRET`:

- **Webhook URL** = `https://panme.shop/api/public/webhooks/panmanager`
- **Redirect URL** (if the client has a global slot) = `https://panme.shop/dashboard/wallet` — we also send `redirect_url` per-order, so a global one is optional.
- Under **Merchants / UPI Account**: confirm a UPI merchant is **connected** and active (green status). If it says "Connect merchant", create-order will keep failing regardless of webhook config.

### 3. Retest

After the two dashboard items above, click **Add Money** again. Two possible outcomes:

- Success → order created, hosted payment page opens, webhook lands and credits wallet.
- Still fails → the improved error toast will now say exactly which field/reason the gateway reported; share that message and I'll fix from there.

## Files touched

- `src/lib/topup.functions.ts` — richer error message + logging in the create-order failure branch.

## Files NOT touched

- `src/routes/api/public/webhooks/panmanager.ts` — no signature step to add per the docs; existing status re-verification is the correct pattern.
- No new secrets, no schema changes, no UI changes.
