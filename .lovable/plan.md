## Goal

PAN Finder mein dono kaam jodna hai:

1. **Backup**: Har successful PAN search ka data Google Sheet mein store ho — full Aadhaar (unmasked), PAN, Date/Time, User Email, Txn Ref.
2. **Cache lookup**: Naya search aaye to pehle Google Sheet check karo (global, sab users ke pichle searches). Agar match milta hai → API call mat karo, sheet se PAN return karo. Wallet se **same ₹100 (current charge)** cut hoga — koi business rule change nahi.

## Flow (naya)

```
User Aadhaar dale
  ↓
Wallet debit (atomic, ₹100) — pehle ki tarah
  ↓
Step A: Google Sheet mein Aadhaar lookup
  ├─ Mil gaya → PAN sheet se utha, status='success' (source='cache')
  │             → pan_search_complete RPC → response done
  │             → Sheet mein dobara likhne ki zarurat nahi
  │
  └─ Nahi mila → Step B: PanManager API call (jaisa abhi hai)
                  ├─ Success → pan_search_complete → background mein
                  │            Google Sheet mein new row append (source='api')
                  └─ Reject  → pan_search_refund (jaisa abhi)
```

Wallet, refund, email/WhatsApp receipts, idempotency (clientTxnId), realtime — sab kuch as-is. Sirf provider call ke pehle ek sheet-lookup step add ho raha hai, aur success ke baad ek background sheet-append.

## Google Sheet structure

Sheet name: `pan_backup` (ek hi tab). Headers row 1:

| A: Date/Time (IST) | B: Aadhaar | C: PAN | D: User Email | E: Txn Ref |

- Aadhaar full 12-digit, plain text format (leading-zero safe).
- Spreadsheet ID `.env` mein `PAN_BACKUP_SHEET_ID` ke roop mein.
- Connected Google Sheets connector use hoga (gateway via `LOVABLE_API_KEY` + `GOOGLE_SHEETS_API_KEY`).

## Technical details

### New server helper: `src/lib/pan-sheet.server.ts`
- `lookupPanByAadhaar(aadhaar)` → reads `pan_backup!B:C` via Sheets API (`values.get`), scans for exact Aadhaar match, returns `{ pan } | null`. Cached in-memory for 60s to limit Sheets quota.
- `appendPanRow({ aadhaar, pan, email, txnRef })` → `values:append` to `pan_backup!A:E` with `valueInputOption=RAW`, fire-and-forget.
- Both use `https://connector-gateway.lovable.dev/google_sheets/v4/...` with required headers.

### Edit: `src/lib/pan.functions.ts` (`panSearch` handler)
After `pan_search_debit` succeeds and before the PanManager `fetch`:

```
const cached = await lookupPanByAadhaar(aadhaar);
if (cached?.pan) {
  await supabase.rpc("pan_search_complete", {
    p_search_id: searchId, p_pan: cached.pan,
    p_tracking: effectiveTxnRef, p_response: { source: "cache" },
  });
  // send debit email/WA (same as success path)
  return { ok:true, status:"success", pan: cached.pan, ... };
}
```

On API success path (after `pan_search_complete`), add:
```
void appendPanRow({ aadhaar, pan, email: userEmail, txnRef });
```
(fire-and-forget; failure sirf console.error, user ko impact nahi).

User email `context.claims.email` se nikalenge.

### No DB schema changes
Wallet rules, RPCs, RLS — sab as-is. Sheet hi cache + backup hai.

## Setup steps (user side)

1. Google Sheets connector already connected — confirm karenge `standard_connectors--list_connections` se.
2. Ek blank Google Sheet banao with tab `pan_backup` aur header row.
3. Spreadsheet ID `.env` ke `PAN_BACKUP_SHEET_ID` secret mein add hoga (`add_secret` tool se).

## Caveats (samjho pehle)

- **Sheets API quota**: 60 reads/min per user. Cache hit lookup har search pe ek read karega — 60s in-memory cache se safe, lekin bohot zyada traffic pe rate-limit ho sakta hai. Long-term ke liye DB-based cache (`public.pan_cache` table) zyada reliable hoga, par aapne abhi sirf sheet maanga hai.
- **Privacy**: Full Aadhaar plain-text sheet mein store hoga. Sheet sirf aapke Google account se accessible rahega (connector OAuth). Kisi ko share mat karna.
- **Latency**: Cache hit pe API call bachegi (faster). Cache miss pe ek extra Sheets read (~200-400ms) lagega.

## Out of scope

- Koi UI change nahi (PAN Finder page same).
- Koi pricing change nahi.
- Koi naya DB table nahi.
- Refund logic same.

## Verification

- Test 1: Naya Aadhaar search → API call → success → sheet mein row appear hona chahiye.
- Test 2: Same Aadhaar dobara search (different clientTxnId) → API call NAHI hona chahiye (provider logs check), wallet cut ho, PAN sheet se return ho.
- Test 3: Wallet balance kam ho → "Insufficient balance" error (existing behaviour).
