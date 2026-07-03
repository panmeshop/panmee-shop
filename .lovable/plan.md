## Goal
OTP verification ko sirf **registration** ke time rakhna. Login sirf email+password se ho (no OTP). Forgot password waise ka waisa OTP flow pe rahega. Baaki UI/animations/styles same.

## Changes

### 1. `src/lib/otp.functions.ts`
- `sendOtp` aur `verifyOtp` ke `purpose` union mein `"register"` add karna (currently `"login" | "reset"`).
- `sendOtp` handler:
  - `purpose === "register"` case: check ki email **already registered na ho** (via `supabaseAdmin.auth.admin.listUsers` — same pattern jo `reset` use karta hai, but inverse). Agar mile → error "Email already registered."
  - Baaki OTP issue + Lovable email send logic same.
  - Subject/HTML template: `"register"` ke liye title "Your registration verification code" / subject `"Verify your ${APP_NAME} registration"`.
- `verifyOtp`: purpose validation update; verify logic identical.

### 2. `src/routes/index.tsx` — RegisterForm
Ye component convert two-step (same visual style/PrimaryBtn/animations, no new components):
- **Step 1 (`"details"`)**: current form as-is, but button label `"REGISTER"` → `"SEND OTP"`.
  - On submit: validate fields (existing checks), Turnstile verify, then call `sendOtp({ purpose: "register" })`. Advance to step 2. Do **not** call `supabase.auth.signUp` yet.
- **Step 2 (`"otp"`)**: same 6-box OTP UI pattern jo `LoginForm` mein hai (reuse structure/CSS classes; masked email info line; Resend link). Button label `"REGISTER"`.
  - On submit: `verifyOtp({ purpose: "register" })` → then `supabase.auth.signUp({ email, password, options: { data: { full_name, mobile } } })` → immediately `supabase.auth.signOut()` (keep existing "no auto-login" rule) → `swalSuccess("Account created successfully! Please login to continue.")` → `onSwitch()` (auto redirect to Login).
  - Resend: call `sendOtp({ purpose: "register", resend: true })`.
  - Back link to edit details (optional small "Edit details" text button, matches existing style).

### 3. `src/routes/index.tsx` — LoginForm
- Remove OTP step entirely. Login = email + password + Turnstile → `supabase.auth.signInWithPassword` → success → `onSuccess()`.
- Delete `sendOtp`/`verifyOtp` imports/usage from LoginForm, OTP state, `verifyAndLogin`, `resend`, `step` state. Button label back to `"LOGIN"`.
- Keep "Forgot Password?" link and `keep` checkbox behavior unchanged.

### 4. `ForgotForm`
- **No changes.** OTP-based reset flow stays exactly as-is (`purpose: "reset"`).

## Non-goals (explicitly untouched)
- WhatsApp/Telegram notifications, transaction emails, wallet, PAN search, dashboard, admin — no changes.
- Email template branding, sender domain (`noreply@notify.panme.shop`), Turnstile, Swal styling — no changes.
- No DB migrations needed (`otp_codes.purpose` is free-form text; new `"register"` value just gets inserted).

## Verification
- Register: fill form → "SEND OTP" → email arrives from `noreply@notify.panme.shop` with "registration verification code" subject → enter 6-digit → account created → auto-redirected to Login screen → login with just email+password works.
- Login: email+password only, no OTP prompt.
- Forgot password: OTP flow works unchanged.
- Registering with an already-used email shows "Email already registered." before OTP is sent.
