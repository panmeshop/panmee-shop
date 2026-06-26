## Issue
`admin_list_users` RPC has `LIMIT 100` hardcoded, so admin panel kabhi bhi 100 se zyada users nahi dikhayega.

## Fix
Migration to update `public.admin_list_users` function — `LIMIT 100` ko `LIMIT 1000` kar dena (Supabase ka default max). Baki function logic same rahega.

Koi frontend ya aur kahin change nahi.