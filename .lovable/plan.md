# Notification Banner Feature

Admin-only "Notification" section that lets admin upload/replace a banner image and toggle it enabled/disabled. When enabled, every logged-in user sees the banner as a popup on the dashboard 1 second after opening the site, with an OK button that dismisses it. Realtime — if admin disables it, popup disappears for open users instantly.

## Scope guarantee
Only these files touched. No changes to payments, PAN, wallet, OTP, SEO, or any other logic.

## Backend

**Storage bucket** `notification-banner` (public read): holds the current banner image at a fixed key like `banner.jpg` (overwrite on replace, so URL stays stable — with a `?v=timestamp` cache-buster stored in settings).

**`app_settings` rows** (existing table, same pattern as `pan_charge` / `min_topup`):
- `notif_enabled` — `"true"` / `"false"`
- `notif_banner_url` — public URL of uploaded banner (with `?v=...`)
- `notif_version` — incremented on every change (used as realtime trigger key)

**Migration**: create the storage bucket + public read policy + admin-only write policy. No schema changes to existing tables.

**Server functions** (added to `src/lib/admin.functions.ts`):
- `adminGetNotification()` — returns `{ enabled, bannerUrl, version }` (admin-gated)
- `adminSetNotificationEnabled({ enabled })` — toggle
- `adminUploadNotificationBanner({ base64, mime })` — uploads via `supabaseAdmin.storage`, overwrites, returns new URL

**Public server function** (added to a new `src/lib/notification.functions.ts`, no auth required so it also works for the dashboard read):
- `getNotification()` — returns `{ enabled, bannerUrl, version }` for any signed-in user; reads from `app_settings` via `supabaseAdmin` (server-only) or a `TO authenticated` SELECT policy on the two setting keys.

## Frontend

**Sidebar** (`src/routes/_authenticated/dashboard.tsx`): add one admin-only entry `Notification` with a `Bell` icon, same styling as `Admin` / `Logs`. Nothing else changed.

**New route** `src/routes/_authenticated/dashboard.notification.tsx`:
- Same theme (`#104e3d`, white card, rounded-xl, matches admin page layout).
- Current banner preview.
- File input → uploads (client reads file → base64 → server fn).
- Enable / Disable toggle button (green when enabled, gray when disabled).
- Loading + saving states with the same spinner pattern already used in `dashboard.admin.tsx`.
- Fully responsive (same `p-4 sm:p-6 md:p-8 max-w-6xl mx-auto` frame).

**Popup on dashboard** (`src/routes/_authenticated/dashboard.index.tsx`):
- On mount, fetch `getNotification()`.
- If `enabled && bannerUrl && !sessionStorage.getItem('notif_seen_' + version)`:
  - After 1000ms, show a centered modal (fixed inset-0, backdrop, rounded card, close on OK).
  - OK button sets `sessionStorage.notif_seen_<version> = 1` and closes.
- Subscribe to Supabase Realtime on `app_settings` (rows for `notif_enabled` / `notif_version`). If disabled changes to false, close popup immediately. If version changes, clear session flag so next open shows new banner.
- Responsive: max-w-md on desktop, full-width padded on mobile, image `object-contain` capped height.

"Every website open per ayega" is scoped to per-browser-session per-version (so it shows once per session, and again when admin uploads a new banner). Confirm below if you want it to appear on **every page load** even within the same tab session — that's a one-line change (`localStorage` → nothing, or drop the seen-flag entirely).

## Files touched
- `supabase/migrations/*` (new — bucket + policies + settings keys defaults)
- `src/lib/admin.functions.ts` (append 3 fns)
- `src/lib/notification.functions.ts` (new — public read)
- `src/routes/_authenticated/dashboard.tsx` (one sidebar entry)
- `src/routes/_authenticated/dashboard.notification.tsx` (new page)
- `src/routes/_authenticated/dashboard.index.tsx` (popup only; stats/activity untouched)

## One clarification before build
Popup frequency: **once per browser session per banner version** (recommended, less annoying), or **every single page load until admin disables**? Say "session" or "every load".
