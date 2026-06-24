## Goal
Make the entire app fully responsive across all device sizes (small phones like iPhone SE, standard phones, large phones, tablets, laptops, desktops) without changing any functionality, content, colors, or design language.

## Scope
Pure CSS/Tailwind class adjustments only. No logic changes, no new features, no content edits, no color/branding changes.

## Pages to audit & fix
1. `src/routes/index.tsx` — landing page
2. `src/routes/trust.tsx`
3. `src/routes/unsubscribe.tsx`
4. `src/routes/_authenticated/dashboard.tsx` — sidebar/topbar shell
5. `src/routes/_authenticated/dashboard.index.tsx` — home
6. `src/routes/_authenticated/dashboard.wallet.tsx`
7. `src/routes/_authenticated/dashboard.pan-finder.tsx`
8. `src/routes/_authenticated/dashboard.pan-list.tsx` — table responsiveness
9. `src/routes/_authenticated/dashboard.profile.tsx`
10. `src/routes/_authenticated/dashboard.support.tsx`
11. `src/routes/_authenticated/dashboard.admin.tsx` — tables/cards

## Responsive rules applied
- Fluid containers: replace fixed widths with `w-full max-w-*` + responsive padding (`px-3 sm:px-4 md:px-6 lg:px-8`).
- Typography scales: `text-base sm:text-lg md:text-xl`, headings `text-xl sm:text-2xl md:text-3xl`.
- Grids: stack on mobile, expand on `sm:`/`md:`/`lg:` (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`).
- Header rows with text + widget: use `grid-cols-[minmax(0,1fr)_auto]` + `min-w-0` + `shrink-0` + `truncate` (per project pattern) so iPhone SE (320px) doesn't clip.
- Tables: wrap in `overflow-x-auto` container so PAN list / admin tables scroll horizontally on phones without breaking layout.
- Buttons/inputs: full-width on mobile (`w-full sm:w-auto`), tap-friendly heights preserved.
- Sidebar drawer (already mobile-friendly) — verify breakpoints; keep desktop sidebar at `md:` and up.
- Modals/sheets: ensure `max-h-[90vh] overflow-y-auto` and responsive width.
- Images: `max-w-full h-auto`; hero images use responsive sizing.
- Spacing: tighter on mobile (`p-3 sm:p-4 md:p-6`), avoid fixed margins that overflow.

## Out of scope
- No copy changes, no color changes, no new components, no removed components.
- No backend/server function changes, no DB changes.
- No package installs.

## Verification
- `bun run build:dev` passes.
- Spot-check key pages with Playwright at 320px (iPhone SE), 390px (iPhone 14), 768px (tablet), 1024px (laptop), 1440px (desktop) — screenshots to confirm no overflow/clipping.
