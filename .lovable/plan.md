## Problem
Same Aadhaar bar-bar search karne par hamesha "LIVE API" badge aata hai, "CACHED" nahi. Matlab sheet se lookup hit nahi ho raha.

## Root cause analysis

Code flow (`src/lib/pan.functions.ts` + `pan-sheet.server.ts`):

1. Pehli search → cache lookup → sheet empty → API call success → `void appendPanRow(...)` **fire-and-forget** (await nahi hai).
2. Server function `return` ho jata hai, response client ko chala jata hai.
3. Cloudflare Worker (TanStack Start runtime) response bhejne ke baad pending promises ko **terminate** kar deta hai — `ctx.waitUntil` ke bina background fetch beech mein cancel ho jata hai.
4. Result: sheet mein row kabhi likhi hi nahi gayi → next search par sheet abhi bhi khaali → fir API hit → fir "LIVE API".

Saath mein in-memory `cache.map.set()` bhi update hota hai, lekin wo us Worker instance ke liye hai. Agla request prayah naya isolate par jata hai jahan cache fir se sheet padhta hai (jo abhi bhi empty hai).

Iske alawa do chhoti possibilities:
- `pan_backup` tab name match nahi karta (case-sensitive). Confirm karne ki zarurat.
- Aadhaar column B mein number ke roop mein store ho gaya aur read par precision lose — 12-digit safe hai, par verify worth karne layak.

## Fix plan

### 1. `src/lib/pan.functions.ts`
Provider-success branch mein append ko **await** karein (fire-and-forget hatayein), taaki Worker response bhejne se pehle row likh de:
```ts
if (pan) {
  try {
    const { appendPanRow } = await import("@/lib/pan-sheet.server");
    await appendPanRow({ aadhaar: data.aadhaar, pan, email: userEmail, txnRef: effectiveTxnRef });
  } catch {}
}
```
(Email send fire-and-forget hi rehne dein — wo critical nahi.)

### 2. `src/lib/pan-sheet.server.ts` — diagnostics
Temporary console.log add karein taaki agar abhi bhi miss ho to logs se confirm ho:
- `loadSheet`: kitne rows mile (`map.size`).
- `lookupPanByAadhaar`: hit/miss + aadhaar last 4 digits.
- `appendPanRow`: HTTP status success/fail.

### 3. Manual verification
Fix deploy hone ke baad:
- Ek nayi Aadhaar se search karein → "LIVE API" milna chahiye.
- Google Sheet kholkar dekhein ki naya row aaya ya nahi (timestamp, aadhaar, PAN columns mein).
- Wahi Aadhaar dobara search karein → ab "CACHED" badge aana chahiye.
- Agar abhi bhi miss ho to server-function logs check karke `loadSheet rows=...` aur `lookup miss` messages se exact reason pakdein (tab name galat, ya read empty, etc.).

### 4. Cleanup
Verification ke baad diagnostic logs hata dein (ya `console.debug` rakhein) taaki noise na bane.

## Out of scope
- Cache TTL change.
- Admin stats UI (user already declined).
- Sheet schema change.
