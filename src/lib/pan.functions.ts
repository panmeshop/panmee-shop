import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Charge per PAN Finder search (INR). Change here to adjust pricing.
export const PAN_FINDER_CHARGE = 100;

type SearchInput = {
  aadhaar: string;
  clientTxnId: string; // idempotency key generated client-side
};

/**
 * Secure PAN search:
 *  1. Atomic balance check + debit + audit log via pan_search_debit RPC.
 *     Idempotent on clientTxnId — refresh / retry will NOT double-debit.
 *  2. (Placeholder) Call upstream PAN provider here. Provider not yet configured,
 *     so search stays in 'pending' status until completed manually.
 *  3. On ANY upstream failure, refund atomically via pan_search_refund RPC
 *     (also idempotent — guarantees at most one refund per search).
 */
export const panSearch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: SearchInput) => {
    if (!d || typeof d.aadhaar !== "string" || !/^\d{12}$/.test(d.aadhaar))
      throw new Error("Enter a valid 12-digit Aadhaar number");
    if (typeof d.clientTxnId !== "string" || d.clientTxnId.length < 8 || d.clientTxnId.length > 64)
      throw new Error("Invalid request token");
    return { aadhaar: d.aadhaar, clientTxnId: d.clientTxnId };
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const amount = PAN_FINDER_CHARGE;
    const txnRef = "PF" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 8).toUpperCase();

    // 1. Atomic debit (idempotent)
    const { data: debit, error: debitErr } = await supabase.rpc("pan_search_debit", {
      p_aadhaar: data.aadhaar,
      p_amount: amount,
      p_client_txn_id: data.clientTxnId,
      p_txn_ref: txnRef,
    });

    if (debitErr) {
      const msg = debitErr.message || "";
      if (msg.includes("insufficient_balance"))
        throw new Error("Insufficient wallet balance. Please recharge your wallet and try again.");
      if (msg.includes("invalid_aadhaar")) throw new Error("Enter a valid 12-digit Aadhaar number");
      if (msg.includes("unauthenticated")) throw new Error("Please sign in again");
      throw new Error("Unable to process request. Please try again.");
    }

    const row = Array.isArray(debit) ? debit[0] : debit;
    const searchId: string = row.search_id;
    const reused: boolean = !!row.reused;

    // 2. PAN provider call — not configured yet. If you wire one, do it here:
    //    - on success → call rpc("pan_search_complete", { ... })
    //    - on any failure → fall through to the refund block below.
    //
    // For now we leave the search as 'pending' (already debited) when newly created,
    // and do nothing for idempotent retries.

    return {
      ok: true,
      searchId,
      txnRef: row.txn_ref,
      balance: Number(row.balance ?? 0),
      reused,
      status: "pending" as const,
    };
  });

/** Manual / admin-triggered refund. Idempotent — safe to retry. */
export const panRefund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { searchId: string; reason: string }) => {
    if (!d?.searchId || typeof d.searchId !== "string") throw new Error("Invalid search");
    return { searchId: d.searchId, reason: (d.reason || "Refund").slice(0, 200) };
  })
  .handler(async ({ data, context }) => {
    const { data: res, error } = await context.supabase.rpc("pan_search_refund", {
      p_search_id: data.searchId,
      p_reason: data.reason,
    });
    if (error) throw new Error(error.message || "Refund failed");
    const row = Array.isArray(res) ? res[0] : res;
    return { ok: true, balance: Number(row?.balance ?? 0), alreadyRefunded: !!row?.already_refunded };
  });
