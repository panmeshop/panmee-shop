## Goal

Referral system ko **puri tarah remove** karna — koi reward credit nahi, koi referral signup tracking nahi, koi "Refer & Earn" UI nahi. Baki sab (PAN search, wallet, top-up, admin, auth) bilkul same rahega.

## Kya hatega

### 1. UI (frontend)
- `src/routes/_authenticated/dashboard.referral.tsx` → file delete
- `src/routes/_authenticated/dashboard.tsx` → sidebar se "Refer & Earn" menu item hata denge
- `src/routes/_authenticated/dashboard.admin.tsx` → admin page ka "Referral" tab / reward-amount setting / blocklist UI (jo bhi referral-related ho) hata denge. PAN charge + Min Top-up settings rahenge.
- `src/routes/index.tsx` (signup page) → referral code input field, `?ref=` URL capture, aur `recordSignupContext` call hata denge. `device-fp` import bhi hatega.
- `src/routes/_authenticated/dashboard.pan-finder.tsx` → `computeDeviceFingerprint` call aur `deviceFp` param hata denge (search flow same rahega).

### 2. Server functions (TanStack)
- `src/lib/referral.functions.ts` → file delete
- `src/lib/device-fp.ts` → file delete
- `src/lib/admin.functions.ts` → `adminGetReferralReward` / `adminSetReferralReward` (aur blocklist/threshold wale agar add hue ho) remove
- `src/lib/pan.functions.ts` → `deviceFp` / `p_device_fp` / `p_ip` params hata denge; `pan_search_complete` ko old signature se call karenge

### 3. Database (ek single migration)
- `pan_search_complete(p_search_id, p_pan, p_tracking, p_response, p_device_fp, p_ip)` overload → **DROP** (anti-abuse wala version)
- Pehla wala `pan_search_complete(p_search_id, p_pan, p_tracking, p_response)` jo **referral logic bhi nahi karega** — ek naya clean version replace karega jo sirf search ko `success` mark kare aur `first_search_at` set kare. Koi referral credit nahi.
- Drop functions: `record_signup_context`, `admin_add_blocklist`, `admin_remove_blocklist`, `admin_set_referral_threshold`, `admin_set_referral_reward`, `get_referral_reward`, `get_my_referral_summary`, `list_my_referrals`, `gen_referral_code`
- `handle_new_user_profile` trigger function → simplify karenge: sirf profile insert karega (name + phone + email_domain). `referral_code`, `referred_by`, `referrals` insert — sab hata.
- Drop tables (CASCADE): `referrals`, `referral_attempts`, `referral_blocklist`
- `profiles` table se columns drop: `referral_code`, `referred_by`, `signup_ip`, `signup_device_fingerprint`, `signup_user_agent`, `email_domain`, `first_search_ip`, `first_search_device_fingerprint`. (`first_search_at` rakhenge — wo PAN flow ka part hai.)
- `app_settings` se keys delete: `referral_reward_amount`, `ref_max_per_day`, `ref_max_per_month`, `ref_max_signups_per_ip_30d`, `ref_min_signup_to_search_sec`
- `wallet_transactions` me jo purane `REFERRAL:*` credits hain — **wo as-is rahenge** (user ka actual balance hai, accounting safe). Sirf system band hoga, history nahi chhedenge.

## Kya same rahega (zero impact)

- PAN Finder search + wallet debit + refund flow
- AutoUPI top-up + webhook
- Admin → User list, wallet adjust, PAN charge, Min top-up
- Auth (signup/login/OTP)
- Wallets aur wallet_transactions data — sab intact

## Verify

Migration ke baad: signup → login → wallet top-up → PAN search → success. Sidebar me "Refer & Earn" nahi dikhega. Admin me referral controls nahi dikhenge. Koi build error nahi.

## Risk note

Ye **destructive** hai — `referrals` / `referral_attempts` / `referral_blocklist` tables aur saare referral codes permanently chale jayenge. Agar future me wapas chahiye to scratch se banana padega. Confirm karo, phir build mode me apply karunga.
