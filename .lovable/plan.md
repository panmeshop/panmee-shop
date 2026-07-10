## Admin Logs Page — Aaj ka Failed PAN Searches

Sirf admin ke liye ek naya "Logs" page banega jo aaj (today, IST) ke failed PAN Finder searches ki list dikhayega. Sidebar me option add hoga (sirf admin ko dikhega), refresh button pe live data reload + spin animation. Baaki koi UI/logic change nahi.

### Data shown per row
- User ka full name
- Mobile number
- **Full 12-digit Aadhaar number**
- Failed reason (refund_reason)
- Time (created_at)

### Changes

**1. DB migration** (needed because currently sirf `aadhaar_last4` store hota hai, full aadhaar kahin nahi):
- `public.pan_searches` me naya nullable column `aadhaar_full text` add karna.
- Naya admin-only RPC `admin_failed_searches_today()` — returns aaj ke (IST midnight se ab tak) `status IN ('rejected','pending')` **YA** `refund_status='refunded'` wale rows ke saath user ka full_name + phone (profiles se join). `has_role(auth.uid(),'admin')` check karega, warna `forbidden`.

**2. `src/lib/pan.functions.ts`** (minimal, sirf 1 line):
- `pan_search_debit` RPC call ke turant baad, ek chhota update: `pan_searches` row me `aadhaar_full = data.aadhaar` set karna (sirf naye row ke liye, us user ka apna row — RLS ke andar). Baaki poori flow same rahegi.

**3. `src/lib/admin.functions.ts`** — naya server fn:
- `adminListFailedToday()` — `requireSupabaseAuth` middleware + admin check, phir `admin_failed_searches_today` RPC call karke rows return karega.

**4. `src/routes/_authenticated/dashboard.tsx`** (sidebar):
- Admin ke liye pehle se hi `Admin` link hai. Uske neeche ek naya conditional link add karega: `{ to: "/dashboard/admin-logs", label: "Logs", icon: FileText }` — sirf `isAdmin` true hone par.

**5. `src/routes/_authenticated/dashboard.admin-logs.tsx`** — naya page:
- Mount pe `adminCheck` → agar admin nahi to silently `/dashboard` redirect (same pattern jaisa admin page me hai).
- Heading: "Failed PAN Searches — Today"
- Refresh button (top-right) — click pe data reload + button ke icon me spin animation (`animate-spin` while loading).
- Table columns: Name | Mobile | Aadhaar (12-digit) | Failed Reason | Time
- Loading skeleton + empty state ("Aaj koi failed search nahi").
- Purane rows (jinme `aadhaar_full` null hai) ke liye fallback: `XXXX-XXXX-<last4>` dikhayenge.

### Kya NAHI change hoga
- PAN Finder UI, wallet, refund logic, admin panel — kuch nahi.
- Existing "Sanjana → Panme" replacement, pan-list, pan-services — untouched.
- Sirf 5 file touch: 1 migration, `pan.functions.ts` (1 chhota update), `admin.functions.ts` (naya fn), `dashboard.tsx` (1 sidebar entry), naya route file.

### Verification
- `tsgo` typecheck pass.
- Admin login → sidebar me "Logs" dikhe, click pe aaj ke failed rows list ho.
- Non-admin login → sidebar me "Logs" na dikhe; direct URL open kare to `/dashboard` pe redirect.
- Refresh button click pe icon spin ho aur latest data aaye.

### Security note (aadhaar storage)
Full 12-digit aadhaar ab DB me plaintext store hoga. RPC sirf admin ko return karega (RLS + `has_role` check). Agar aap chahen to baad me encryption ya sirf-admin-view masking add kar sakte hain — abhi ke liye requirement ke mutabik as-is.