## Goal
Add a new "Pan Services" item to the dashboard sidebar (with a small "New" badge) that opens a new page showing two cards ("Update Number" and "Download PAN") styled like the home dashboard's StatCard, each with a "Free" badge and an action button that opens an external Protean link.

## Changes

### 1. New route — `src/routes/_authenticated/dashboard.pan-services.tsx`
- Path: `/dashboard/pan-services`
- Layout: `p-4 sm:p-6 md:p-8 max-w-6xl mx-auto`, heading "Pan Services"
- Grid of 2 cards (`grid-cols-1 md:grid-cols-2 gap-4`)
- Card visual = same shape/animation as home `StatCard` but **white background** (border + shadow + hover lift + animated background blob), brand color `#0f5d4a` for text/icon accents
- Each card contains:
  - Icon + title
  - Green "Free" pill (top-right or under title)
  - Short one-line description
  - Button "Open" (brand-green) that does `window.open(url, "_blank", "noopener,noreferrer")`
- Card data:
  - **Update Number** → `https://onlineservices.proteantech.in/paam/endUserAddressUpdate.html` (icon: `UserCog` / `Phone`)
  - **Download PAN** → `https://onlineservices.proteantech.in/paam/requestAndDownloadEPAN.html` (icon: `Download`)

### 2. Sidebar — `src/routes/_authenticated/dashboard.tsx`
- Add new nav entry between Wallet/PAN Finder area:
  ```
  { to: "/dashboard/pan-services", label: "Pan Services", icon: FileText, badge: "New" }
  ```
- Render the `badge` (when present) as a small pill on the right of the nav link: `ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-400 text-[#104e3d]` — matches sidebar palette, no other style changes.

## Out of scope
- No changes to home dashboard, other pages, colors, or animations.
- No backend, no DB.
- Links open in new tab; no auth, no tracking.

## Verification
- Build passes (`bun run build:dev`).
- Manual: sidebar shows "Pan Services" with "New" badge → click → page renders 2 white cards with "Free" pill → "Open" button opens correct Protean URL in a new tab.
