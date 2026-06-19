The latest server log shows the old SMTP issue is gone. The current failure is now:

`missing_unsubscribe`: the email service requires every runtime app email to include an unsubscribe token.

Plan:
1. Update the shared email sender so it creates or reuses an unsubscribe token for the recipient before calling the email service.
2. Keep using the verified sender domain `notify.panme.shop` instead of direct Hostinger SMTP, because direct SMTP sockets are blocked in this runtime.
3. Keep OTP behavior unchanged: generate code, store hash, send the same verification email content, and show the same UI messages.
4. Make the email sender fail with a clear server log if token creation or the email API fails.
5. Verify by checking server logs after the change to confirm the `missing_unsubscribe` error no longer appears.

Technical details:
- Reuse the same `email_unsubscribe_tokens` pattern already used by the existing app-email route.
- Add `unsubscribe_token` to the `sendLovableEmail` payload in `src/lib/email/hostinger-smtp.server.ts`.
- No new secrets are needed.