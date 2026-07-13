## Plan: Silently block right-click site-wide

**Change (only this, nothing else):**
- Edit `src/routes/__root.tsx` — add a `useEffect` inside `RootComponent` that adds a `contextmenu` listener on `document` calling `e.preventDefault()`, and removes it on cleanup. Silent (no alert, no toast, no message).

**What will NOT change:**
- AutoUPI webhook, PAN Finder, wallet, top-up, refund, OTP/forgot password (`src/lib/otp.functions.ts`), Telegram/WhatsApp, admin, DB, migrations, routes, UI styles, head metadata, auth — all untouched.
- Only 1 file modified: `src/routes/__root.tsx` (adds ~8 lines inside existing `RootComponent`).

**Verification / proof:**
- Show diff of `__root.tsx` (only the added `useEffect`).
- Confirm no other file touched.
- Test in preview: right-click anywhere → context menu does not appear, no popup/message shown.
