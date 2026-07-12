## Revert payment gateway to AutoUPI

Roll back the wallet top-up gateway to the original AutoUPI integration and remove all PanManagerAI gateway code. Keep the unrelated PanManagerAI **PAN-lookup** service (`src/lib/pan.functions.ts`) untouched — that is a different API, not the payment gateway.

### Changes

1. **`src/lib/topup.functions.ts`** — restore the pre-swap AutoUPI version (from commit before `4a69603`):
   - `GATEWAY_BASE = "https://autoupi.lovable.app"`
   - Use `AUTOUPI_API_KEY` (no api-secret needed)
   - Webhook URL: `${origin}/api/public/webhooks/autoupi`
   - Remove all PanManagerAI create-order fields, "webhook URL missing" error text, etc.

2. **`src/routes/api/public/webhooks/panmanager.ts`** — delete the file.

3. **`src/routeTree.gen.ts`** — auto-regenerates on next build; no manual edit.

### Not touched
- `src/lib/pan.functions.ts` (PAN lookup — different service, keep as-is)
- `src/routes/api/public/webhooks/autoupi.ts` (already exists, still correct)
- `src/routes/trust.tsx`, `src/lib/tx-notify.server.ts` (already say AutoUPI)
- No other files, no UI, no schema changes

### Secret required
`AUTOUPI_API_KEY` must be set in the project secrets for the reverted flow to work. If it was removed during the swap, you'll need to re-add it.
