## Goal
Remove the OTP step from registration. Keep everything else identical to the previous flow.

## Changes

**`src/routes/index.tsx` (register form only)**
- Remove the two-step register flow (SEND OTP → OTP boxes → Verify & Register).
- Restore single-step register: fields (Name, WhatsApp, Email, Password) + Cloudflare Turnstile + "Register" button.
- On submit: verify Turnstile, then call `supabase.auth.signUp` directly (same as previous pre-OTP flow), then auto-redirect to login with email prefilled.
- Remove register-specific OTP state, handlers, and imports (`sendOtpFn`/`verifyOtpFn`) from the register section only.

**Login flow** — untouched (already email + password only).

**Forgot Password flow** — untouched (OTP stays exactly as-is).

**`src/lib/otp.functions.ts`** — leave as-is (still used by forgot password). No backend/DB changes.

**No other changes**: WhatsApp, transaction emails, wallet, PAN services, sidebar, admin, styling — all untouched.

## Out of scope
- No DB migration (the `register` purpose in `otp_codes` constraint can stay; harmless).
- No changes to email templates, WhatsApp, or any other feature.
