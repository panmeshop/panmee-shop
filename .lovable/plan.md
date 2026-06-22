1. Backend: `src/lib/pan.functions.ts` mein `panSearch` response mein `source` field add karna.
   - Cache hit branch: `source: "cache"` bhejein.
   - Provider success branch: `source: "api"` bhejein.
2. Frontend: `src/routes/_authenticated/dashboard.pan-finder.tsx` mein success result state mein `source` field add karna.
   - Jab `source === "cache"` ho, result card mein ek "Cached" badge dikhayein (e.g. "Cached from backup sheet").
3. Build/typecheck run karke verify karna ki changes break nahi karte.

Technical detail:
- `panSearch` returns `source` along with existing fields; UI only consumes it for the badge.
- No extra stats/dashboard work because user wants to check count directly in Google Sheet.