## Goal

Panme Shop ko "PAN finder / lost PAN / aadhar to pan / mera aadhar kho gaya / free aadhar to pan finder / nsdl pan finder" jaise queries pe rank karana. **Sirf SEO changes** — AutoUPI, PAN Finder logic, wallet, auth, UI kuch nahi chhuunga.

## Honest expectation (pehle ye samajh lo)

Google me **"#1 rank" ki 101% guarantee koi bhi nahi de sakta** — na main, na koi SEO tool. Ye Google decide karta hai based on:

- Site authority (Semrush pe abhi Panme Shop ka authority score naya hai → strong sites 3-6 months lete hain)
- Content depth (abhi `/` sirf login form hai — Google ke paas rank karne ke liye "content" hi nahi hai)
- Backlinks (kaun tumhari site link karta hai)

Main **on-page SEO 100% properly** karunga (jo tumhare control me hai). Iske baad ranking 4-12 hafte me organically improve hoti hai. Main jhooth nahi bolunga.

## Kya karunga (sirf SEO files, koi feature touch nahi)

### 1. Homepage (`src/routes/index.tsx`) — sirf `head()` enrich

Current: 1 title + 1 description. Replace with full SEO metadata:

- **Title:** "Aadhaar to PAN Finder | Lost PAN Card Recover Online | Panme Shop"
- **Meta description:** target keywords ke saath 155-char natural sentence
- **Keywords meta** (aadhar to pan finder, lost pan find, mera aadhar kho gaya, nsdl pan finder, free aadhaar to pan, pan card search, etc.)
- **Open Graph + Twitter card** tags (title, description, image, url, type)
- **Canonical:** `https://panme.shop/`
- **JSON-LD:** Organization + WebSite (with SearchAction) + Service (PAN Finder) + FAQPage (10-12 real Hindi+English questions like "Mera aadhar kho gaya kya karu", "aadhar se pan kaise nikale", "nsdl pan finder free hai kya"). **FAQ schema Google me rich snippet dilata hai — ye #1 ke bagal me bhi dikh sakta hai.**
- UI pe **kuch visible nahi badlega** — sab `<head>` aur JSON-LD me hai, form untouched.

### 2. Public content route for crawlers — `src/routes/services.tsx` (naya, chhota)

Google ko rank karne ke liye "content" chahiye. Ek chhota `/services` page:

- Sections: PAN Finder, Lost PAN Recovery, Aadhaar-to-PAN, Online CSC/Cyber Cafe services, NSDL PAN services
- Har section me 60-100 words natural Hindi+English mixed
- Apna khud ka `head()` (unique title/description/og/canonical)
- Homepage se koi visible link add nahi karunga (tumne "no UI changes" bola) — sirf sitemap se crawler ko milega. Chaho to baad me nav link add kar lena.

### 3. `public/robots.txt` (naya)

```
User-agent: *
Allow: /
Disallow: /dashboard/
Disallow: /api/
Sitemap: https://panme.shop/sitemap.xml
```

### 4. `src/routes/sitemap[.]xml.ts` (naya server route)

Public routes: `/`, `/services`, `/trust`. Dashboard, api, unsubscribe excluded.

### 5. `src/routes/__root.tsx` — sirf sitewide defaults

- `og:site_name`, `og:locale` (`en_IN`, `hi_IN`)
- Default `Organization` JSON-LD (name: Panme Shop, url, logo)
- `<html lang="en-IN">`
- `theme-color` meta
- Baaki root head already good hai — sirf missing tags add.

### 6. `src/routes/trust.tsx` — chhota head upgrade

Uska apna title/description/canonical (already exists route hai, sirf head enhance).

## Kya NAHI karunga (guarantee)

- ❌ AutoUPI, webhook, wallet code — untouched
- ❌ PAN Finder logic (`pan.functions.ts`) — untouched
- ❌ Auth / OTP / register / login — untouched
- ❌ Admin, logs, sidebar — untouched
- ❌ Homepage ka form/UI visible design — untouched
- ❌ Koi npm package install — nothing
- ❌ Koi DB migration — nothing

## Live proof (implement karne ke baad)

Deploy karne ke baad main **Semrush tools** se real-time check karke dikhaunga:

- `keyword_research`: target keywords ka volume, difficulty, CPC
- `serp_analysis`: har keyword ke top-10 competitors kaun hain, aur "kya main compete kar sakta hu"
- `domain_analysis`: panme.shop ka current SEO snapshot
- `seo_trend`: har hafte progress track

Ye real Google data hai — main kuch bhi banaunga nahi. Report tumhe dikhaunga.

## Files touched (total)

Modified: `src/routes/index.tsx` (head only), `src/routes/__root.tsx` (head only), `src/routes/trust.tsx` (head only)
Created: `src/routes/services.tsx`, `src/routes/sitemap[.]xml.ts`, `public/robots.txt`

**6 files, zero business-logic changes.**