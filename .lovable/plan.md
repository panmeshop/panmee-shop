## Plan

The verification email is failing because the current sender now correctly supplies an unsubscribe token, but the required email infrastructure table is missing in the connected database.

### Steps
1. Set up the missing Lovable email infrastructure so the unsubscribe token table and related email support tables exist.
2. Keep using the verified sender domain `notify.panme.shop`; no Hostinger SMTP fallback because direct SMTP sockets are blocked in this runtime.
3. Re-test the OTP email flow and check logs for the current failure signal.
4. If the table exists but the schema cache is stale, refresh/retry the email send path and confirm the error no longer appears.

### Expected result
Verification emails should send successfully instead of showing “Could not send verification email. Please try again.”