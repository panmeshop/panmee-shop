# Passbook mein har transaction ke saath "Balance After"

## Kya milega
User ki History (passbook) aur Admin Passbook mein har entry ke neeche chhota sa likha hoga:
"Balance: ₹50.00" — yani us transaction ke baad wallet mein kitna bacha.

Example: wallet ₹100 → PAN search ₹50 debit → entry par "Balance: ₹50.00".

Yeh purane aur naye sab transactions, sab users par lagega. Maine check kiya: sabhi 1,833 wallets ka balance unki history se exactly match karta hai, isliye purane entries ka balance sahi calculate hoga.

Baaki kuch nahi badlega — payment, debit/credit, refund logic same rahega.

## Technical details
- Migration: `wallet_transactions.balance_after numeric` column.
- Backfill: completed transactions ka running sum (credit +, debit −) per user, `created_at, id` order mein; pending/failed rows ko pichhle balance ke barabar.
- BEFORE INSERT/UPDATE trigger: naye/complete hone wale row ka `balance_after` = pichhle completed sum ± amount (wallet row lock existing RPCs pehle se lete hain, isliye race-safe). Wallet RPCs untouched.
- UI: `dashboard.transactions.tsx` aur `AdminPassbook.tsx` (+ `admin-passbook.ts` select) mein `balance_after` chhote text mein dikhana.
- Test: running balance calculation (100 credit → 50 debit = 50).
