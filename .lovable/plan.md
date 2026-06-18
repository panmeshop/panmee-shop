# Referral Anti-Abuse Hardening

Goal: Only reward a referrer when the referred user is genuinely new and completes a real first PAN search. Block common bypasses (temp mail, device clone, data clear, multi-account, self-referral, repeat phone/email). No UI changes, no business-logic changes outside the referral reward path.

## Signals collected at signup & first search

Add to `profiles` (nullable, populated on signup/first search):
- `signup_ip` (inet), `signup_ip_hash` (text)
- `signup_device_fp` (text) — client-computed FingerprintJS-style hash
- `signup_user_agent` (text)
- `email_domain` (text, lowercased) — derived
- `phone_e164` (text) — already have `phone`; normalize
- `first_search_ip` (inet), `first_search_device_fp` (text)

New table `referral_blocklist`:
- `kind` (`email_domain` | `email` | `phone` | `ip` | `device_fp`)
- `value` (text), `reason` (text)
- Admin-manageable. Seeded with ~80 known disposable email domains (mailinator, tempmail, guerrillamail, 10minutemail, yopmail, trashmail, dispostable, getnada, sharklasers, etc.).

New table `referral_attempts` (audit trail for every rejected/accepted reward decision):
- `referrer_id`, `referred_user_id`, `decision` (`paid` | `rejected`), `reason` (text), `signals` (jsonb).

## Server-side checks (executed inside `pan_search_complete`, before crediting)

A referral is paid ONLY if ALL pass; otherwise marked `rejected` with reason, no wallet credit, attempt logged:

1. **Self-referral**: `referrer_id != referred_user_id`, and signup IP/device_fp/phone/email ≠ referrer's.
2. **Email uniqueness**: no other `auth.users` row with same email (case-insensitive) created before this user. Disposable domain check against `referral_blocklist`.
3. **Phone uniqueness**: no other `profiles.phone` equals this user's phone. Blocklist check.
4. **Device fingerprint**: `signup_device_fp` not already used by any other user (referrer or other referrals). Blocklist check.
5. **IP heuristics**: signup IP not shared with referrer; not more than N (default 3) signups from same IP in last 30 days. Blocklist check.
6. **Velocity cap**: referrer earned ≤ `max_referrals_per_day` (default 5) and ≤ `max_referrals_per_month` (default 30) paid rewards.
7. **Search legitimacy**: PAN search must be `status='success'`, not refunded, amount ≥ current `pan_finder_charge`, and it must be the user's first-ever successful search (already enforced).
8. **Account age guard**: referred user's first search must occur ≥ `min_seconds_between_signup_and_search` (default 30s) after signup — blocks instant scripted flows.

All thresholds stored in `app_settings` with admin RPCs (no UI yet; values editable from existing Admin → Referral tab later).

## Capture flow (minimal client touch points)

- **Signup** (`src/routes/index.tsx`): include `device_fp`, `user_agent` in signUp metadata. `handle_new_user_profile` trigger writes them + email domain + signup IP (from `request.headers` via server fn wrapper that records IP — call a new public `record_signup_context` RPC right after signup succeeds).
- **First PAN search** (`pan_search_debit` already runs): add a server fn `record_search_context` invoked alongside, storing IP + device_fp on `profiles.first_search_*` for the first search only.

Device fingerprint: lightweight hash from `navigator.userAgent + language + screen + timezone + canvas` (no extra dependency; ~40 lines). Stored hashed, never raw.

## Admin (no new UI in this change)

- RPC `admin_add_blocklist(kind, value, reason)` / `admin_remove_blocklist(id)` / `admin_list_referral_attempts()` — callable later from existing admin page if desired. Not surfacing UI per "without any other changes".

## Files touched

- New migration: schema additions, blocklist seed, rewritten `pan_search_complete` with guard chain, new helper RPCs, new admin RPCs.
- `src/lib/referral.functions.ts`: add `recordSignupContext`, `recordSearchContext`.
- `src/routes/index.tsx`: compute device_fp, pass in signup metadata, call `recordSignupContext` post-signup.
- `src/routes/_authenticated/dashboard.pan-finder.tsx` (or wherever PAN search is initiated): call `recordSearchContext` after a successful search.
- New util `src/lib/device-fp.ts`.

No changes to UI styling, sidebar, admin page, or referral dashboard.

## Outcome

- Genuine new user (unique email/phone/device/IP, non-disposable, real search) → instant wallet credit to referrer.
- Any bypass attempt → referral silently marked `rejected` with reason in audit log; user search still completes normally; no reward paid.
