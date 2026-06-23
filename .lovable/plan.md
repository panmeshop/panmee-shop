## Goal
Sidebar mein naya **Profile** section add karna with:
1. Password change (current → new → confirm)
2. Telegram connect (one-time per user, deep-link + /start)
3. Real-time Telegram notifications: Login/Signup OTP, Reset OTP, Wallet transactions

Baki app ka koi UI/logic change nahi hoga — sirf addition.

## Bot details (user-provided)
- Bot: `@PanmeShopBot`
- Token: `8818919976:AAEPzLCvwzhlgz5Y1MIHW9ncQ1VIfXJudo8` → secret `TELEGRAM_BOT_TOKEN` mein store hoga
- Webhook secret: `TELEGRAM_WEBHOOK_SECRET` (auto-generate)

## Database (1 migration)
Naya table `public.telegram_links`:
- `user_id uuid PK references auth.users`
- `chat_id bigint unique not null`
- `username text`, `first_name text`
- `linked_at timestamptz default now()`
- `link_token text unique` (pending state ke liye, /start payload)
- `status text` ('pending' | 'linked')
- RLS: user apna row read kar sake; insert/update server-side hi.
- GRANT SELECT to authenticated, ALL to service_role.

## Server functions (`src/lib/profile.functions.ts`)
- `changePassword({ currentPassword, newPassword })` — middleware `requireSupabaseAuth`. Pehle current verify (re-signIn with email+currentPassword via admin or sign-in attempt), fir `supabaseAdmin.auth.admin.updateUserById`.
- `getTelegramStatus()` → returns `{ status, chatId, username, linkUrl }`. Agar linked nahi to ek fresh `link_token` generate karke `pending` row insert kare aur `https://t.me/PanmeShopBot?start=<token>` return kare.
- `unlinkTelegram()` (optional, future) — abhi skip.

## Server route (`src/routes/api/public/telegram/webhook.ts`)
- POST handler, verify `X-Telegram-Bot-Api-Secret-Token` header against `TELEGRAM_WEBHOOK_SECRET`.
- Parse update, agar `/start <token>` aaya to `telegram_links` mein us token wala pending row dhundo, `chat_id`, `username` fill karke `status='linked'` kar do, then bot ko welcome message bhejo.
- Idempotent — already-linked chat_id ho to ignore.

## Notification helper (`src/lib/telegram-notify.server.ts`)
- `notifyUser(userId, text)` — `telegram_links` se chat_id le, Bot API `sendMessage` call. Fire-and-forget try/catch.
- Hook into existing flows (no UI change):
  - **OTP send**: jahan OTP send hota hai (`src/lib/otp.functions.ts`) — after SMS/email send, agar user linked hai to Telegram par bhi same OTP bhejo. Same format use karenge jo email mein hai.
  - **Wallet transactions**: `wallet_topup_credit` aur `pan_search_debit/refund` ke baad existing email helper jaisa pattern — server fn mein await ke baad `notifyUser` call. Format: same as transaction email.

## UI (`src/routes/_authenticated/dashboard.profile.tsx` — naya route)
- Sidebar mein `dashboard.tsx` nav array mein new entry `{ to: '/dashboard/profile', label: 'Profile', icon: User }` add (sirf ek line — koi other change nahi).
- Page do clean sections:
  1. **Change Password** card: 3 inputs (Current, New, Confirm), validation (min 8, match), submit button, SweetAlert success/error using existing `swal.ts`.
  2. **Telegram** card:
     - Status badge real-time: "Not connected" / "Pending — open Telegram & press Start" / "Connected as @username" — green dot.
     - "Connect Telegram" button → opens `linkUrl` in new tab.
     - Pending state mein 3-sec polling on `getTelegramStatus` jab tak `linked` na ho jaye (max 2 min), fir success swal.
     - Connected card mein chat_id last-4 + linked-at timestamp, "What you'll receive" list (OTP, Reset OTP, Wallet txns).
- Styling: existing `#104e3d` green theme, cards with `rounded-2xl`, `shadow-sm`, consistent with `dashboard.wallet.tsx` look. No global token changes.

## Secrets to add
- `TELEGRAM_BOT_TOKEN` (via `add_secret` — user paste karega)
- `TELEGRAM_BOT_USERNAME` = `PanmeShopBot` (hardcode in helper, no secret needed)
- `TELEGRAM_WEBHOOK_SECRET` (auto-generate)

## Webhook registration
Migration ke baad sandbox se `setWebhook` curl run karenge pointing to `https://project--8d64e235-3585-4cc6-9351-c0da356183ff-dev.lovable.app/api/public/telegram/webhook` with secret_token header. Production publish ke baad dobara published URL ke liye.

## Out of scope
- Existing PAN Finder, Wallet, Admin pages — koi badlav nahi
- Email/SMS flows — chalti rahengi same, Telegram sirf parallel mirror
- Group/channel support, message templates editor
