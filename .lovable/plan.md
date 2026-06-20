## Goal
Make the whole site fully mobile-friendly without changing any business logic, copy, colors, or features. Only layout/responsive tweaks.

## Changes

### 1. Dashboard layout (`src/routes/_authenticated/dashboard.tsx`)
- Convert the fixed 256px sidebar into a responsive shell:
  - Mobile (`<md`): top bar with logo + hamburger button; sidebar slides in as a `Sheet` drawer from the left.
  - Desktop (`md+`): unchanged — sidebar stays exactly as today.
- On mobile, hide "Home" and "PAN List" nav items (per request). Both remain visible on desktop. Routes still work if visited directly.
- Main `<Outlet />` area gets proper top padding on mobile to clear the top bar.

### 2. Inner pages — responsive tightening only (no logic changes)
Apply the same pattern across each page: reduce paddings on mobile, stack grids to single column, make tables horizontally scrollable, shrink oversized headings, ensure buttons/inputs are full-width on small screens.

Files touched:
- `dashboard.index.tsx` — stat cards already `grid-cols-1 md:grid-cols-3`; tighten padding (`p-4 md:p-8`), shrink heading on mobile, ensure activity table wraps in `overflow-x-auto` (already there).
- `dashboard.wallet.tsx` — stack columns, full-width amount input/buttons on mobile, scrollable transaction table.
- `dashboard.pan-finder.tsx` — single column form on mobile, full-width search button, result card padding reduced.
- `dashboard.pan-list.tsx` — wrap table in `overflow-x-auto`, reduce padding, stack filters.
- `dashboard.support.tsx` — single column on mobile, reduce padding.
- `dashboard.admin.tsx` — tables scrollable, tabs/filters stack on mobile.
- `routes/index.tsx` (landing) — hero text size scales (`text-3xl md:text-5xl`), CTA buttons full-width on mobile, sections stack.
- `routes/trust.tsx` — paddings + heading scale.

### 3. Responsive primitives used
- Tailwind breakpoints: default = mobile, `sm:`/`md:` for larger.
- Grid pattern: `grid-cols-1 sm:grid-cols-2 md:grid-cols-3`.
- Headers with widgets: `grid grid-cols-[minmax(0,1fr)_auto] gap-3 sm:flex sm:items-center sm:justify-between` + `min-w-0` / `truncate` / `shrink-0`.
- Tables: wrap in `<div className="overflow-x-auto -mx-4 px-4">`.
- Sidebar drawer: shadcn `Sheet` (already in project).

## Out of scope
- No changes to email logic, server functions, auth, DB, or any business rules.
- No color/theme/typography changes.
- Desktop appearance stays identical.

## Verification
- Use Playwright at viewport 390×844 to screenshot `/`, `/dashboard`, `/dashboard/wallet`, `/dashboard/pan-finder`, `/dashboard/pan-list`, `/dashboard/support` and confirm no horizontal scroll, no clipped controls, hamburger opens drawer, and Home/PAN List are hidden in the mobile nav.
- Re-screenshot at 1280 wide to confirm desktop is unchanged.
