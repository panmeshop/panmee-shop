
# Admin Panel — Wallet Adjust + PAN Charge Setting

Ek secure admin-only page banayenge jaha aap kisi bhi user ka wallet balance add/deduct kar sako aur PAN Finder ka charge change kar sako. Sab kuch role-based hoga (sirf admin), aur har action audit log me ja raha hai.

## 1. Database changes (ek migration me)

**a) Role system (security best practice):**
- `app_role` enum (`admin`, `user`)
- `user_roles` table (`user_id`, `role`) — roles profile pe nahi rakhenge (privilege escalation se bachne ke liye)
- `has_role(uuid, app_role)` SECURITY DEFINER function — RLS me use hoga
- RLS policies: user sirf apna role dekh sake; sirf admin manage kare

**b) App settings table:**
- `app_settings(key text PK, value jsonb, updated_at, updated_by)`
- Seed: `pan_finder_charge = 100`
- RLS: sab authenticated read kar sake, sirf admin update kare

**c) Admin RPCs (SECURITY DEFINER, sirf admin call kar sake):**
- `admin_wallet_adjust(p_user_id uuid, p_amount numeric, p_type text /* credit|debit */, p_note text)` — atomic balance update + `wallet_transactions` row (note: "Admin adjustment: ...", ref_txn_id: `ADMIN:<uuid>`)
- `admin_set_pan_charge(p_amount numeric)` — `app_settings` update + audit
- `admin_list_users(p_search text)` — email/phone/name se search, balance ke saath
- Har RPC start me `has_role(auth.uid(), 'admin')` check karega; nahi to `forbidden` exception

**d) PAN charge ko DB-driven banayenge:**
- `pan_search_debit` ko update karenge: agar `p_amount` NULL aaye to `app_settings` se padhe
- `src/lib/pan.functions.ts` me `PAN_FINDER_CHARGE` constant hata kar server-side se charge fetch karna

## 2. Server functions (`src/lib/admin.functions.ts`)

Sab `requireSupabaseAuth` middleware ke saath:
- `adminListUsers({ search })` → users + balance
- `adminAdjustWallet({ userId, amount, type, note })`
- `adminGetPanCharge()` / `adminSetPanCharge({ amount })`

RPCs already admin check karte hain, par server fn me bhi `has_role` verify karenge (defense in depth).

## 3. Admin UI

Naya route: `src/routes/_authenticated/dashboard.admin.tsx`
- Top guard: agar current user admin nahi → "Access denied" message
- Tabs / sections:
  1. **Users & Wallet** — search box, table (name, phone, email, balance), har row pe "Adjust" button → dialog (Credit/Debit, amount, note)
  2. **PAN Charge Setting** — current charge display + input + Save button
- Sidebar me "Admin" link sirf admin role ko dikhayenge

## 4. Aapko admin banana

Migration ke baad ek SQL snippet dunga (ya seed me daal denge) jo aapke user_id ke against `('<your-uuid>', 'admin')` insert kare. Aapka user_id main `auth.users` se phone/email se nikal lunga jab approve karenge.

## Technical notes

- Wallet adjust hamesha RPC se — direct UPDATE nahi (audit + atomicity)
- Debit ke time insufficient balance check
- Sab adjustments `wallet_transactions` me visible honge user ko (transparency)
- PAN charge change instant lagega (next search se)
- Existing security memory ko update karunga (admin RPCs add karne ke baare me)

Approve karo to migration aur code dono ek saath bana deta hu.
