
## Goal

Brevo connector ko project se link karke 2 tarah ke emails bhejna:
1. **OTP emails** (login + password reset) — currently Gmail SMTP se ja rahe hain, Brevo API pe shift karenge
2. **Payment confirmation emails** — wallet top-up successful hone pe automatic email

Dono templates clean, branded, minimal — koi extra fluff nahi.

## Steps

### 1. Brevo connection link karna
- `standard_connectors--connect` se Brevo (connector_id: `brevo`) ko is project se link karenge
- Link hone pe `BREVO_API_KEY` automatically secret ke roop me available ho jayegi
- Sender email: `shop.panme@gmail.com` (Brevo dashboard me verify hona chahiye — agar verified nahi hai to aapko Brevo me jaake sender verify karna padega)

### 2. Shared Brevo email helper
Naya file: `src/lib/brevo.server.ts`
- Single function `sendBrevoEmail({ to, subject, html, text })`
- Connector gateway pe POST karega: `https://connector-gateway.lovable.dev/brevo/smtp/email`
- Headers: `Authorization: Bearer ${LOVABLE_API_KEY}`, `X-Connection-Api-Key: ${BREVO_API_KEY}`
- Sender: `{ name: "PAN Finder", email: "shop.panme@gmail.com" }`

### 3. OTP emails ko Brevo pe shift
File edit: `src/lib/otp.functions.ts`
- `worker-mailer` (Gmail SMTP) wala block hata kar `sendBrevoEmail()` call karenge
- `GMAIL_APP_PASSWORD` secret par dependency khatam
- OTP code generate, hash, DB store — yeh sab same rahega
- Email body: existing branded template (green gradient, big code box) ko thoda refine — sirf code + 10 min validity + footer

### 4. Payment confirmation email (NEW)
Top-up flow me success ke baad email bhejna:
- File edit: `src/routes/api/public/webhooks/autoupi.ts` (jab payment confirmed ho)
- User ka email auth.users se fetch karenge (admin client)
- `sendBrevoEmail()` call — template me: amount credited, new wallet balance, transaction id, date
- Idempotent — same txn pe dobara email nahi jaye (DB me ek `payment_email_sent_at` column ya transaction me flag check)

### 5. Templates (simple + beautiful)
Inline HTML, same brand colors as existing OTP email:
- **Brand**: `#0f5d4a` (dark green), soft `#e8f4ef` accents, white bg
- **OTP template**: heading + 6-digit code (big, letter-spaced, green box) + "10 min valid" line + footer
- **Payment template**: heading "Payment received" + amount (₹) prominent + small details table (txn id, date, balance) + footer
- Koi promotional content, social links, ya unnecessary detail nahi

## Technical details

- Brevo API endpoint: `POST /smtp/email` via gateway
- Payload shape: `{ sender, to: [{email}], subject, htmlContent, textContent }`
- Error handling: gateway non-2xx pe throw with status + body snippet
- Gmail SMTP code (`worker-mailer`) aur `GMAIL_APP_PASSWORD` reference remove
- `LOVABLE_API_KEY` already provisioned; `BREVO_API_KEY` connect step pe aayega

## What stays unchanged
- OTP DB schema (`otp_codes`), turnstile flow, resend logic, reset password flow — sab same
- Wallet/top-up business logic — sirf email send add hoga
- Auth/PAN/admin — kuch nahi chhuga

## Risk
- Agar `shop.panme@gmail.com` Brevo me sender verify nahi hai, emails fail honge. Aapko Brevo dashboard → Senders & IPs me yeh email verify karna hoga (ya naya verified sender batao).
