## Goal
OTP emails ko wapas Lovable ke apne email system (notify.panme.shop subdomain) se bhejna, jaisa pehle set up tha. Gmail connector path hataana OTP flow se. Baaki kuch nahi chhedna.

## Steps

1. **Verify Lovable email infra status**
   - `email_domain--check_email_domain_status` se confirm karna ki `notify.panme.shop` verified/active hai.
   - Confirm karna ki `email_send_log`, `email_send_state`, pgmq queues aur `process-email-queue` cron project me maujood hain. Agar missing hain, `email_domain--setup_email_infra` run karna (yahi pehle "enqueue_email function not found" error ki root cause thi).

2. **Update `src/lib/otp.functions.ts`**
   - Gmail (`sendViaHostinger`) call hatana.
   - Wapas Lovable queue path lagana: `supabase.rpc('enqueue_email', { queue_name: 'transactional_emails', payload: {...} })` with rendered HTML, subject, recipient, `message_id` (idempotency key like `otp-<email>-<timestamp>`), and unsubscribe token.
   - Sender: `noreply@notify.panme.shop`, from name: `Panme Shop`.
   - Purpose-based subject same rakhna (login vs reset).

3. **No other changes**
   - WhatsApp OTP mirror, UI, PAN search, wallet, transaction receipts (Gmail wale) — sab as-is.
   - Sirf OTP email path Lovable subdomain pe shift hoga.

## Verification
- Preview me OTP request trigger karke `email_send_log` me `pending → sent` row check karna.
- Inbox me `noreply@notify.panme.shop` se OTP aana chahiye.

## Technical notes
- Agar `enqueue_email` RPC abhi bhi missing nikle, `email_domain--setup_email_infra` mandatory hai warna wahi purana error dobara aayega.
- Transaction receipts (top-up/PAN search) Gmail par hi chalte rahenge — user ne unko touch karne ko nahi kaha.
