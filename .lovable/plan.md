## What I found

- The live server is still receiving PanManagerAI’s exact error:
  ```text
  403 API client configuration incomplete
  missingFields: ["webhookUrl"]
  ```
- Your webhook endpoint itself is reachable: production logs show successful POSTs to:
  ```text
  https://panme.shop/api/public/webhooks/panmanager → 200
  ```
- So this is not a broken webhook route in the app. The gateway is rejecting order creation before payment starts because the API Client connected to the saved API key still reports `webhookUrl` missing.

## Why this can happen even after you set it

Most likely one of these:

1. The webhook URL was added to a different PanManagerAI API Client than the one whose key/secret are saved in this app.
2. PanManagerAI requires the webhook URL in API Client settings, but also accepts/needs `webhookUrl` in the create-order request. Earlier we removed it to match the pasted docs, but the live gateway response still specifically asks for it.
3. The app’s production deployment may still be using old saved credentials or an older build.

## Fix plan

1. Re-add `webhookUrl` to the create-order payload while keeping all official doc fields intact.
2. Keep `udf1` limited to 25 characters as required by PanManagerAI docs.
3. Do not change UI, wallet logic, database, webhook handler, or any other app behavior.
4. Validate TypeScript only.
5. After deployment, retest Add Money. If the same error remains, the remaining cause is definitely the PanManagerAI API Client dashboard/credentials mismatch, not app code.

## Exact intended payload

```json
{
  "client_txn_id": "...",
  "amount": "100",
  "customer_name": "...",
  "customer_mobile": "...",
  "udf1": "first 25 chars of user id",
  "webhookUrl": "https://panme.shop/api/public/webhooks/panmanager",
  "redirect_url": "https://panme.shop/dashboard/wallet?topup=success&mid=..."
}
```

## No other changes

Only `src/lib/topup.functions.ts` will be updated.