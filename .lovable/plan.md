## Changes (only 2, nothing else)

**1. `src/routes/_authenticated/dashboard.admin-logs.tsx`**
- `formatAadhaar()` → always show masked `XXXX XXXX 1234` (last 4 only), even when full aadhaar exists.
- Dedupe rows client-side by `aadhaar_last4` — keep only the latest (first, since list is already ordered `created_at desc`) failed attempt per aadhaar for today.

**2. Nothing else touched**
- No DB migration, no RPC change, no `pan.functions.ts` change, no sidebar change, no styling / layout / column change.
- `aadhaar_full` still stored in DB (from previous change) but simply not rendered.
- Refresh button, table columns (Name, Mobile, Aadhaar, Failed Reason, Time), admin gate, empty state — all unchanged.

## Confirmation
Sirf `dashboard.admin-logs.tsx` ka `formatAadhaar` aur rows rendering (dedupe by last4) change hoga. Koi aur file, koi aur logic, koi aur UI touch nahi hoga.
