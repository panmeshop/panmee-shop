## Problem

Register pe "Failed to issue code" isliye aa raha hai kyunki `public.otp_codes` table pe purana CHECK constraint hai:

```
CHECK (purpose = ANY (ARRAY['login', 'reset']))
```

Naya register flow `purpose = 'register'` insert karta hai → constraint violation → insert fail → line 87 pe hum "Failed to issue code" throw karte hain.

Server logs bhi dikha rahe hain koi Lovable email failure nahi hai — matlab email tak pahoncha hi nahi, insert step pe hi ruk gaya.

## Fix

Ek migration jo `otp_codes_purpose_check` constraint ko drop karke naya banaye jo `'register'` bhi allow kare:

```sql
ALTER TABLE public.otp_codes DROP CONSTRAINT otp_codes_purpose_check;
ALTER TABLE public.otp_codes
  ADD CONSTRAINT otp_codes_purpose_check
  CHECK (purpose = ANY (ARRAY['login'::text, 'reset'::text, 'register'::text]));
```

Bas itna hi. Koi code, UI, ya doosri table touch nahi hogi. Login aur forgot password same-to-same chalte rahenge.

## Verify

Register form fill karke SEND OTP dabao → OTP inbox me aana chahiye, "Failed to issue code" nahi.
