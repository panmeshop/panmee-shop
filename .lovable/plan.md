## Goal
Admin Notification page pe ek tab switcher add karna — **Notification** aur **PAN Finder** — aur PAN Finder tab se service ko UI-level pe disable karne ka system banana. Backend PAN search API / debit / refund logic bilkul untouched rahega.

## Admin side (`src/routes/_authenticated/dashboard.notification.tsx`)

- Top pe do tab buttons: **Notification** (default active) aur **PAN Finder**. Same site colour `#104e3d` for active, gray for inactive. Fully responsive.
- **Notification tab**: current textarea + enable/disable + save/delete — as-is, no change.
- **PAN Finder tab**:
  - Ek Enable/Disable toggle button (default = Enabled, same style as notification toggle).
  - Ek textarea (notepad style, same design as notification) me admin red-warning message likhega (e.g. "Service temporarily unavailable, please try later"). Save / Update / Delete buttons same pattern.
  - Sab kuch same `#104e3d` colour scheme, no gradients.

## Backend (settings only — NO change to pan search logic)

- New migration on `public.app_settings`:
  - `panfinder_enabled boolean default true`
  - `panfinder_message text default ''`
  - `panfinder_version bigint default 0` (for Realtime bump)
- Extend RLS "authenticated can read notif settings" policy (or add sibling) to allow reading these panfinder keys too — so client can subscribe.
- New RPCs (admin-only, same shape as existing notification ones):
  - `admin_get_panfinder()` → `{ enabled, message, version }`
  - `admin_set_panfinder_enabled(p_enabled boolean)`
  - `admin_set_panfinder_message(p_message text)`
- New server functions in `src/lib/admin.functions.ts`: `adminGetPanFinder`, `adminSetPanFinderEnabled`, `adminSetPanFinderMessage`. Follow existing `adminGet/SetNotification*` pattern exactly.
- **`src/lib/pan.functions.ts` — untouched.** No server-side gating. Debit/credit/refund/cache logic remains identical.

## User side (`src/routes/_authenticated/dashboard.pan-finder.tsx`)

- Read `panfinder_enabled` and `panfinder_message` from a public read (same pattern as dashboard notification popup fetch) + Realtime subscription so toggle reflects instantly without refresh.
- When **disabled**:
  - Aadhaar `<input>` gets `disabled` + `cursor-not-allowed` + muted background so user cannot type.
  - SEARCH button gets `disabled` + `cursor-not-allowed`.
  - Directly below the button (no popup), render a red inline notice with the admin-typed message — red border, red bg tint, red text. Multi-line supported.
- When **enabled**: input/button behave normally, red notice not rendered. Toggling from admin removes it in real-time.
- Only UI gating — the existing `runSearch` call and all logic stay same.

## Files touched
```text
supabase/migrations/<new>.sql          (add columns + RPCs + policy)
src/lib/admin.functions.ts             (add 3 server fns)
src/routes/_authenticated/dashboard.notification.tsx   (tab switcher + PAN Finder tab)
src/routes/_authenticated/dashboard.pan-finder.tsx     (UI disable + inline red notice + realtime)
```

No other file, no change to pan search / wallet / topup / webhooks / sidebar / dashboard popup.

## Confirm before I build
1. Red inline message — **admin types it himself** in the PAN Finder tab textarea (like notification text), right? Or hardcode a fixed message?
2. Default state on first load = **Enabled** (service ON). OK?
