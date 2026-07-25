Small UI-only update to the admin Notification page (`src/routes/_authenticated/dashboard.notification.tsx`):

1. Remove the entire "Live preview" section from the page.
2. Replace any gradient color usage on this page with the site's standard button color (`#104e3d`) — specifically the preview card's gradient header and background.
3. No other files or logic touched.

This keeps the existing text-based notification system, save/update/delete flow, and realtime dashboard popup behavior unchanged.