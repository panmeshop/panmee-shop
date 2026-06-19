# Hostinger SMTP se Email Sending Setup

## Goal
OTP aur app notifications `contact@panme.shop` (Hostinger mailbox) se directly bhejna, taaki Lovable Cloud credits na lagein aur sender address user-friendly dikhe.

## Scope clarification
- Yeh sirf **outgoing (sending)** ke liye hai. Incoming mail Hostinger pe waise hi aata rahega.
- Lovable Auth ke built-in emails (Supabase Auth wale) bhi Hostinger SMTP se jayein — iske liye Supabase Auth me custom SMTP configure karna padega (separate step, niche bataya hai).
- "Unlimited" nahi hai — Hostinger limits apply hongi (~100–200/day plan ke hisaab se).

## Steps

### 1. Hostinger SMTP credentials secrets me store karna
4 secrets add karne padenge (aapko form me values daalni hongi, main values dekh nahi sakta):
- `SMTP_HOST` — e.g. `smtp.hostinger.com`
- `SMTP_PORT` — `465` (SSL) ya `587` (TLS)
- `SMTP_USER` — `contact@panme.shop`
- `SMTP_PASSWORD` — Hostinger mailbox password

### 2. Nodemailer install karna
`nodemailer` package install hoga — SMTP ke liye standard Node library. Cloudflare Worker runtime me yeh kaam karta hai (TCP socket support via nodejs_compat).

### 3. Naya SMTP send helper banana
File: `src/lib/email/hostinger-smtp.server.ts`
- Nodemailer transporter banayega Hostinger SMTP ke saath
- `sendViaHostinger({ to, subject, html, text })` function expose karega
- Server-only — frontend me kabhi import nahi hoga

### 4. OTP send function update karna
`src/lib/otp.functions.ts` me current Lovable email send call ko replace karenge `sendViaHostinger` se. From address hoga `"PanMe Shop" <contact@panme.shop>`. Reply user ko aapke inbox me hi aayegi.

### 5. App transactional sends bhi switch karna (optional, agar chahiye)
Agar koi aur transactional template hai (welcome, order confirmation etc.) — unko bhi Hostinger route pe shift kar sakte hain. Aap bataiye chahiye ya nahi.

### 6. Supabase Auth ke built-in emails ke liye (optional)
Agar password reset / magic link / signup confirmation bhi Hostinger se chahiye:
- Supabase Dashboard → Project Settings → Auth → SMTP Settings me wahi 4 credentials daalni hongi
- Yeh aapko khud Supabase dashboard me karna hoga (Lovable tool se nahi hota)
- Main exact steps bata dunga jab us point pe pahunchenge

### 7. Lovable Email infrastructure ka kya karein
Do options:
- **A) Rehne do as-is** — `notify.panme.shop` delegation chalu rahega but use nahi hoga. Safe, no breakage.
- **B) Disable karo** — `notify.panme.shop` ke NS records aapko Hostinger DNS se manually hatane padenge. Recommend tab jab fully migrate ho jayein.

Default: **A** (rehne dete hain, baad me hata sakte hain).

## Technical details (for reference)

- Nodemailer Cloudflare Workers pe `nodejs_compat` flag ke saath kaam karta hai (TCP support enabled). Yeh project pehle se compat mode pe hai.
- SMTP secrets sirf server functions me read hongi (`process.env.SMTP_*`) — browser bundle me leak nahi hongi.
- From header format: `"PanMe Shop" <contact@panme.shop>` — display name + actual mailbox.
- Error handling: SMTP fail hone pe user-facing error generic rahega; details server logs me jayengi.

## Risks
- Hostinger SMTP slow ho sakta hai busy time pe (1–3 sec per email vs Lovable ka ~200ms).
- Daily limit cross hua to mailbox temporarily block ho sakta hai.
- Spam folder risk Gmail pe — first few OTPs check karna.

## Deliverable
Plan approve karne ke baad main:
1. Pehle aapse SMTP secrets maangunga (`add_secret` form).
2. Nodemailer install karunga.
3. Helper + OTP function update karunga.
4. Aap test karenge ek OTP bhej ke.
