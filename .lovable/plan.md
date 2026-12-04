# Self-hosting handover guide (website code unchanged)

## Goal
Aapko ek guide file milegi, jisse aap ya aapka developer website ko khud host kar sakein. Website ka koi bhi feature nahi badlega. Users ka data (accounts, wallet, history) aapke Supabase mein jaise hai waise hi rahega, isliye kisi user ka nuksaan nahi hoga.

## Guide mein kya hoga
1. Code GitHub se kaise lena hai aur server par kaise chalana hai (build aur start commands).
2. Saari zaroori keys ki list, jo naye server par daalni hongi (sirf naam, values nahi):
   - Supabase: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY
   - Payment: AUTOUPI_API_KEY / WEBHOOK_SECRET, AUTOUPI2_*, AUTOUPI3_*
   - PAN providers: PANMANAGER_API_KEY / SECRET, APIZONE_API_KEY, FINPAYULTRA_API_KEY, RCVERIFICATION_API_KEY
   - Others: TURNSTILE_SECRET_KEY, SANJANA_WA_API_KEY, TELEGRAM_BOT_TOKEN / WEBHOOK_SECRET, STRIPE_SECRET_KEY
3. Webhook URLs jo gateways mein same rahenge (panme.in/api/public/webhooks/autoupi, autoupi2, autoupi3, panmanager) — domain same rahega to kuch badalna nahi padega.
4. Switch karne ka safe order, taaki koi payment miss na ho:
   naya server ready → keys daalo → test → panme.in ka DNS naye server par → Lovable se domain hatao.
5. Supabase Auth mein Site URL / redirect URLs check karna.

## Dhyan dene wali baat
- "Forgot password" OTP email aur email suppression abhi Lovable ki email service se chalte hain. Lovable ke bahar yeh kaam nahi karenge; developer ko koi doosri email service (jaise Resend ya SMTP) lagani padegi. Is guide mein iska clear note hoga.
- Cloudflare Workers par yeh setup seedha nahi chalta. Guide Node.js server (jaise Hostinger/VPS) ke liye hogi, jo pehle se configured hai. Cloudflare sirf DNS/proxy ke liye use ho sakta hai.

## Technical details
- Deliverable: /mnt/documents/PANME_Self_Hosting_Guide.md. Isme koi project file change nahi hogi.
- Build: `bun install && bun run build`, start: the existing Node start script (Nitro node-server output).
- Env var list `process.env.*` usages se li gayi hai; LOVABLE_API_KEY sirf otp/email routes mein use hota hai.
