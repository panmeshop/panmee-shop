## Goal
Fully remove the payment/transaction confirmation **email** system and the Gmail connector wiring. Keep everything else (OTP via Lovable email domain, WhatsApp notifications, Telegram notifications, wallet, PAN, UI) exactly as-is.

## What gets removed

**Files deleted**
- `src/lib/tx-email.server.ts` — Gmail-based transaction receipt sender
- `src/lib/topup-email.server.ts` — wrapper for topup receipts
- `src/lib/email/hostinger-smtp.server.ts` — Gmail connector (Google Mail gateway) sender

**Call sites cleaned (email calls removed, WhatsApp + Telegram notifications preserved inline)**
- `src/routes/api/public/webhooks/autoupi.ts` — remove `sendTopupReceiptForUserId` import/call. Replace with inline WhatsApp + Telegram top-up notification (same content the current tx-email path was already firing) so users still get real-time WA/TG on successful top-up.
- `src/lib/topup.functions.ts` — same: remove `sendTopupReceiptForUserId` call, keep WA/TG notification for manual top-up path.
- `src/lib/pan.functions.ts` — remove all three `sendTxEmailForUserId` calls (debit / refund / etc.). Replace with direct calls to `sendTxWhatsAppForUserId` (from `src/lib/whatsapp.server.ts`) and `notifyUser` + `tplTx` (from `src/lib/telegram.server.ts`), so PAN search debit/refund still notifies via WhatsApp + Telegram, just no email.

## Gmail connector

- The Google Mail connector secret `GOOGLE_MAIL_API_KEY` will no longer be referenced by any code after the deletions above.
- I will point the user to disconnect the Google Mail connector from **Project Settings → Connectors** (I can't unlink connections from code). This fully severs the Gmail connection.

## Verification / bug scan (no code changes)

After the edits I will:
1. `rg` for any lingering references to `tx-email`, `topup-email`, `hostinger-smtp`, `sendViaHostinger`, `sendTxEmail`, `sendTopupReceipt`, `GOOGLE_MAIL_API_KEY`, `cashmaxsolutions@gmail.com` — must all be gone from `src/` (support page display email stays, that's a support address, not the sender).
2. Run the project's typecheck (`tsgo`) to catch any import breakage.
3. Confirm OTP flow (`src/lib/otp.functions.ts` → Lovable email domain `notify.panme.shop`) is untouched.
4. Confirm WhatsApp (`src/lib/whatsapp.server.ts`) + Telegram (`src/lib/telegram.server.ts`) helpers still compile and are still called from the top-up webhook, manual top-up, and PAN debit/refund paths.
5. Confirm no route/loader imports a deleted file.

## Out of scope (untouched)
- OTP email system (Lovable `notify.panme.shop`)
- WhatsApp / Telegram templates and delivery
- Wallet, PAN services, admin, sidebar, profile, auth flows, UI

## Technical notes
- `tx-email.server.ts` currently also drives WhatsApp + Telegram mirrors. Those calls will be lifted into the call sites (autoupi webhook, topup.functions, pan.functions) so user notifications don't regress — only the email leg is dropped.
- No DB migration. No secret changes from code (user removes the Gmail connector in Settings).
