# Fix: Forget password "email not found" bug

## Root cause

`src/lib/otp.functions.ts` (sendOtp handler) checks if the email exists using:

```ts
supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 })
```

DB currently has **2554 auth users**. `listUsers` only returns the first 1000, so any user registered after that gets "No account found with this email." on forget-password. The same bug affects `purpose: "register"` (it may fail to detect an existing email → duplicate signup attempt).

## Fix (minimal, only this — nothing else touched)

Replace the in-memory `listUsers` scan with a direct lookup by email. Two safe options; I'll use Option A because it's a one-call, index-backed query and avoids paging entirely.

**Option A — `getUserByEmail` via Admin API (preferred)**

```ts
const { data: found, error } = await supabaseAdmin.auth.admin.getUserByEmail(data.email);
const exists = !!found?.user && !error;
```

Apply in both branches:
- `purpose === "reset"` → if `!exists` → throw "No account found with this email."
- `purpose === "register"` → if `exists` → throw "Email already registered."

**Option B (fallback if the installed supabase-js version doesn't expose `getUserByEmail`)** — page through `listUsers` in a loop until fewer than `perPage` rows come back, or short-circuit as soon as the email is found:

```ts
let exists = false;
for (let page = 1; page <= 20; page++) {
  const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error("Unable to verify email");
  if (list.users.some(u => (u.email ?? "").toLowerCase() === data.email)) { exists = true; break; }
  if (list.users.length < 1000) break;
}
```

I'll try Option A first; if the SDK version doesn't have it, fall back to Option B in the same edit.

## Scope guarantees (as requested)

- Only `src/lib/otp.functions.ts` will change — the two `listUsers({ page: 1, perPage: 1000 })` blocks inside `sendOtp.handler`.
- **No changes** to: AutoUPI payment gateway, PAN Finder, webhooks, wallet logic, DB schema, UI, routes, `resetPassword` handler flow, Telegram/WhatsApp, or anything else.
- No new dependencies, no migrations, no secrets.

## Verification after fix

1. Call `sendOtp({ email: <known existing user beyond first 1000>, purpose: "reset" })` via preview → should send OTP, not throw.
2. Call with a definitely-nonexistent email → still correctly throws "No account found with this email."
3. `register` path with an existing email → correctly throws "Email already registered."
