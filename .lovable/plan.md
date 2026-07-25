## Goal
Replace image-based notification banner with a text-based system. Same real-time logic, same enable/disable flow, same popup animation — only the content type changes from Base64 image to plain text.

## Changes

### 1. Database migration
- Rename/repurpose `notif_banner` key in `app_settings` to store **plain text** (instead of Base64 image). Keep the same key name `notif_banner` so existing enable/disable + version logic keeps working untouched.
- No schema changes needed (it's a JSONB value).
- Existing image data (if any) will be cleared once admin saves new text.

### 2. Admin Notification page (`src/routes/_authenticated/dashboard.notification.tsx`)
Replace image upload UI with:
- A **textarea** (notepad-style) for admin to type the notification message (multi-line, ~5-6 rows)
- **Save** button → calls existing `setBannerFn` with the text string
- **Delete/Clear** button (trash icon) → clears the text
- **Enable/Disable** toggle (unchanged)
- Live preview card showing how the text will appear in the popup
- Same color scheme and card styling as current admin panel

### 3. Dashboard popup (`src/routes/_authenticated/dashboard.index.tsx`)
Replace `<img>` rendering with a **beautifully styled text card**:
- Gradient/subtle background matching site theme
- Rounded shape, soft shadow, proper padding
- Text rendered with `whitespace-pre-wrap` so line breaks from admin are preserved
- Same 1-second delay on load, same center-aligned OK button, same zoom-in/zoom-out animation
- Same Realtime auto-hide when admin disables
- Fully responsive (mobile + PC)

### 4. Server functions (`src/lib/notification.functions.ts` or wherever `setBannerFn` lives)
- `setBanner` already accepts a string — no signature change needed
- Remove any Base64/image-size validation, keep a reasonable text length cap (e.g. 2000 chars, already in RPC)

## What stays untouched
- Enable/Disable logic
- Realtime subscription + version bumping
- Popup timing (1s delay), OK button behavior, animations
- Admin sidebar entry
- All other pages, payment flows, PAN finder, logs, SEO, right-click block, etc.

## Deliverable
Admin types text in a notepad-style textarea → saves → all logged-in users see a beautifully styled text popup on dashboard with smooth animation → click OK to dismiss → admin can disable/delete to remove instantly via Realtime.
