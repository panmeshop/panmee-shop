Plan:

1. Update only the admin user listing path.
2. Replace the current `adminListUsers` data fetch so it does not rely on the Supabase RPC row response that is being capped at 1000.
3. Fetch all auth users in pages on the server after admin verification, then load matching wallet/profile data in safe batches and return the complete list to the existing admin UI.
4. Keep the UI, payment, notification, email, wallet adjustment, PAN charge, and all other logic untouched.
5. Verify the admin badge uses the full returned user list count instead of stopping at 1000.