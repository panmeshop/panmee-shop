# admin.panme.in — sirf Admin ke liye alag address

## Cloudflare Worker hosting
Lovable app ko Cloudflare Worker par deploy karna supported nahi hai. Website Lovable Publish se hi live rahegi (panme.in). Backend (Supabase) same rahega. Is part mein koi change nahi hoga.

## Kya banega
- admin.panme.in naya address, same website se juda hua.
- admin.panme.in kholne par sirf Admin login dikhega (same email/password).
- Login ke baad sirf Admin panel dikhega — user dashboard, wallet, PANME, sidebar ke user options nahi.
- Agar non-admin login kare to "Access denied" dikhega aur sign-out ho jayega.
- panme.in par sab kuch pehle jaisa rahega (admin option bhi abhi jaisa — chahein to baad mein hata sakte hain).

## Steps
1. Project settings mein admin.panme.in custom domain add karna, DNS record lagana (Cloudflare DNS mein A record 185.158.133.1, proxy off).
2. Website address check: agar host admin.panme.in hai to `/` → admin login, login ke baad seedha admin panel.
3. admin.panme.in par admin ke alawa saare user pages block (admin panel par redirect).
4. Admin ki pehchaan wahi existing role check se hogi — koi naya password ya account nahi.

## Technical details
- Host check `window.location.hostname === "admin.panme.in"` root layout / dashboard guard mein; existing `has_role` server check unchanged.
- admin host par `dashboard.tsx` layout sidebar sirf Admin entries dikhaye; `dashboard.admin.tsx` logic unchanged.
- Supabase Auth redirect URLs mein `https://admin.panme.in` add karna.
- Koi payment, PAN, wallet ya database logic change nahi.
