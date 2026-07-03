## Problem

Register per "Security check failed" isliye aa raha hai kyunki Cloudflare Turnstile ka token **single-use** hota hai — ek baar verify karne ke baad wahi token dobara siteverify pe bhejo to `success: false` deta hai.

Abhi register flow me token 2 baar use ho raha hai:

1. `verifyCaptchaFn({ turnstileToken })` — token consume ho gaya ✅
2. `sendOtpFn({ turnstileToken })` — wahi token, ab invalid ❌ → "Security check failed."

Login flow me bhi same duplicate call hai (line 418), lekin waha `sendOtpFn` nahi chalta so failure tab nahi dikhta — phir bhi cleanup ke liye theek karna chahiye.

Forgot password flow sirf `sendOtpFn` call karta hai (single use) — wo already sahi hai, chhedna nahi.

## Fix (frontend only, `src/routes/index.tsx`)

- **Register `sendOtpStep` (lines ~254-258):** `verifyCaptchaFn` wali line hata do. `sendOtpFn` khud hi `verifyTurnstile` karta hai server pe, so ek hi call kaafi hai.
- **Login `onSubmit` (lines ~416-420):** duplicate `verifyCaptchaFn` block same reason se hata do (login me OTP nahi hai, lekin agar future me kuch add ho to token already burn ho chuka hoga; abhi bhi bekar ki extra network call hai). Agar aap chahte ho ki login pe captcha check ho hi, to `verifyCaptchaFn` rakh sakte hain kyunki uske baad koi doosri server call token dobara use nahi karti — is case me sirf register wali line hataenge.

Recommended: **sirf register wali `verifyCaptchaFn` line hatao** (minimum change, exact bug fix). Login untouched.

Backend (`src/lib/otp.functions.ts`), UI, styling, aur baaki koi bhi flow touch nahi hoga.

## Verify

- Register form fill karo → Turnstile complete → SEND OTP → OTP inbox me aana chahiye, "Security check failed" nahi.
- Login aur forgot password same-to-same kaam karte rahein.
