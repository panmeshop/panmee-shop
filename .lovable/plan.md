# Safety Audit — Wallet, Refund, Pending (report + 1 fix)

## Audit result (checked live data, no changes made)

Sab kuch check kiya — **koi bypass nahi mila**:

- Negative balance wale wallets: **0** (balance ke bina PAN find possible nahi).
- Wallet balance vs transaction ledger mismatch: **0** users (har user ka balance uske credit/debit ke exactly barabar).
- Double credit / double debit (same reference ya same search par do transaction): **0**.
- Paid top-up jiska credit miss hua: **0**. Top-up status: 1739 paid, 762 expired, 87 failed, 5 pending (normal).
- Success hone ke baad galat refund: **0** cases.
- Last 7 din: 254 success, 119 rejected (sabhi refunded), 1 pending.

## Ek asli problem mili

**6 searches "pending" me atke hain jinka ₹50 debit hua par refund nahi hua** (aaj 16:26 IST wali ek, aur 14/18/24/27 July ki purani). Ye tab hota hai jab provider call ke beech me request crash/timeout ho jaye — us case me na success record hota hai, na refund chalta hai, aur paisa user ka phans jata hai. Aaj tak iska koi automatic safety net nahi tha.

## Fix (sirf itna)

1. **Ek reconciliation function** banana: jo bhi search 10 minute se zyada `pending` hai aur `refund_status='none'` hai aur uska amount > 0 hai, usko existing `pan_search_refund` logic se refund kar do (wahi idempotent `:REFUND` reference guard — double credit impossible).
2. Ise **har 5 minute pe pg_cron** se chalana, taki aage koi bhi stuck case khud-ba-khud 10 min me refund ho jaye.
3. Jo 6 purane stuck cases hain, unhe **ek baar** isi safe function se refund kar dena.

Koi doosra change nahi: PAN provider logic, routes (A/B/C, Auto Route), payment gateway, UI, admin pages — sab waise hi rahenge.

## Technical notes

- Naya SECURITY DEFINER function `pan_reconcile_stuck_searches()` jo internally same wallet-credit + `wallet_transactions` insert + `pan_searches` (rejected/refunded) update karega, per-row `FOR UPDATE` lock ke saath, aur `ref_txn_id = <txn_ref>:REFUND` exists-check se idempotent rahega.
- Grants: sirf `service_role`/cron; client roles ko execute nahi milega.
- pg_cron schedule: `*/5 * * * *`.
