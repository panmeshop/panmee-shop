import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Charge per PAN Finder search (INR).
export const PAN_FINDER_CHARGE = 100;

const PROVIDER_URL = "https://panmanagerai.in/service-api/v1/instant-aadhaar-to-pan/find-pan";

type SearchInput = {
  aadhaar: string;
  clientTxnId: string;
};

/**
 * Secure PAN search flow:
 * 1. Atomic balance check + debit + audit log via pan_search_debit RPC (idempotent on clientTxnId).
 * 2. Call PanManager Instant Aadhaar → PAN provider.
 * 3. On provider success → pan_search_complete (status='success', PAN + tracking stored).
 *    On provider rejection / non-success → pan_search_refund (atomic refund, idempotent).
 *    On network / unexpected errors → pan_search_refund as well.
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
    const { supabase } = context as any;
    // Charge is read live from app_settings inside the RPC (pass null → uses get_pan_charge()).
    const txnRef = "PMI-PF-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();






    // 1. Atomic debit (idempotent on clientTxnId)
    const { data: debit, error: debitErr } = await supabase.rpc("pan_search_debit", {
      p_aadhaar: data.aadhaar,
      p_amount: null,
      p_client_txn_id: data.clientTxnId,
      p_txn_ref: txnRef,
    });

    if (debitErr || !debit) {
      const msg = (debitErr?.message || "") + " " + (debitErr?.details || "") + " " + (debitErr?.hint || "");
      console.error("pan_search_debit error", { debitErr });
      if (msg.includes("insufficient_balance"))
        throw new Error("Insufficient wallet balance. Please recharge your wallet and try again.");
      if (msg.includes("invalid_aadhaar")) throw new Error("Enter a valid 12-digit Aadhaar number");
      if (msg.includes("invalid_amount")) throw new Error("Invalid charge configuration. Contact support.");
      if (msg.includes("invalid_client_txn_id")) throw new Error("Invalid request token. Please retry.");
      if (msg.includes("unauthenticated")) throw new Error("Please sign in again");
      // Surface the actual DB message so users / logs can see the real cause
      throw new Error((debitErr?.message || "Wallet debit failed").slice(0, 200));
    }

    const row = Array.isArray(debit) ? debit[0] : debit;
    const searchId: string = row.search_id;
    const reused: boolean = !!row.reused;
    const effectiveTxnRef: string = row.txn_ref ?? txnRef;

    // Idempotent retry — don't call the provider again
    if (reused) {
      return {
        ok: true,
        searchId,
        txnRef: effectiveTxnRef,
        balance: Number(row.balance ?? 0),
        reused: true,
        status: "pending" as const,
      };
    }

    const userEmail: string = (context as any)?.claims?.email ?? "";

    // 1b. Cache lookup — check Google Sheet first; if hit, skip provider.
    try {
      const { lookupPanByAadhaar } = await import("@/lib/pan-sheet.server");
      const cached = await lookupPanByAadhaar(data.aadhaar);
      if (cached?.pan) {
        const { error: completeErr } = await supabase.rpc("pan_search_complete", {
          p_search_id: searchId,
          p_pan: cached.pan,
          p_tracking: effectiveTxnRef,
          p_response: { source: "cache" },
        });
        if (!completeErr) {
          const successBalance = Number(row.balance ?? 0);
          try {
            const { data: srow } = await supabase
              .from("pan_searches")
              .select("amount")
              .eq("id", searchId)
              .maybeSingle();
            const { sendTxEmailForUserId } = await import("@/lib/tx-email.server");
            void sendTxEmailForUserId({
              userId: (context as any).userId,
              kind: "debit",
              amount: Number(srow?.amount ?? 0),
              balance: successBalance,
              reference: effectiveTxnRef,
              note: "PAN Finder search (cache)",
            });
          } catch {}
          return {
            ok: true,
            searchId,
            txnRef: effectiveTxnRef,
            balance: successBalance,
            reused: false,
            status: "success" as const,
            pan: cached.pan,
            tracking: effectiveTxnRef,
            source: "cache" as const,
          };
        }
      }
    } catch (e) {
      console.error("[panSearch] cache lookup error:", (e as Error).message);
    }

    // 2. Provider call
    const apiKey = process.env.PANMANAGER_API_KEY;
    const apiSecret = process.env.PANMANAGER_API_SECRET;

    if (!apiKey || !apiSecret) {
      // No provider configured — refund and surface a clean error
      await supabase.rpc("pan_search_refund", { p_search_id: searchId, p_reason: "Provider not configured" });
      throw new Error("PAN provider not configured. Please contact support.");
    }

    let providerJson: any = null;
    let providerOk = false;
    let providerStatusCode = 0;

    try {
      const resp = await fetch(PROVIDER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "x-api-secret": apiSecret,
        },
        body: JSON.stringify({ aadhaar_number: data.aadhaar }),
      });
      providerStatusCode = resp.status;
      const text = await resp.text();
      try {
        providerJson = text ? JSON.parse(text) : null;
      } catch {
        providerJson = { raw: text };
      }
      // Per docs: wallet debit on `status: true`. We've already debited, so on `status !== true` we refund.
      providerOk = resp.ok && providerJson && providerJson.status === true;
    } catch (e: any) {
      providerJson = { error: e?.message ?? "Network error" };
      providerOk = false;
    }

    if (providerOk) {
      // Extract PAN + tracking from typical response shapes
      const d2 = providerJson?.data ?? providerJson?.result ?? providerJson ?? {};
      const pan: string =
        d2.pan_number ?? d2.pan ?? d2.PAN ?? providerJson?.pan_number ?? providerJson?.pan ?? "";
      const tracking: string =
        d2.tracking_id ?? providerJson?.tracking_id ?? d2.tracking ?? effectiveTxnRef;

      const { error: completeErr } = await supabase.rpc("pan_search_complete", {
        p_search_id: searchId,
        p_pan: pan || "",
        p_tracking: tracking,
        p_response: providerJson,
      });
      if (completeErr) {
        // Shouldn't happen — log shape mismatch, but data is already committed by provider
        throw new Error("Search completed but failed to record. Contact support: " + effectiveTxnRef);
      }

      const successBalance = Number(row.balance ?? 0);
      // Fire-and-forget real-time receipt for the debit
      try {
        const { data: srow } = await supabase
          .from("pan_searches")
          .select("amount")
          .eq("id", searchId)
          .maybeSingle();
        const { sendTxEmailForUserId } = await import("@/lib/tx-email.server");
        void sendTxEmailForUserId({
          userId: (context as any).userId,
          kind: "debit",
          amount: Number(srow?.amount ?? 0),
          balance: successBalance,
          reference: effectiveTxnRef,
          note: "PAN Finder search",
        });
      } catch {}
      // Backup row to Google Sheet for future cache hits.
      // MUST await — Cloudflare Worker terminates pending promises after response,
      // so fire-and-forget gets cancelled and the row never lands in the sheet.
      if (pan) {
        try {
          const { appendPanRow } = await import("@/lib/pan-sheet.server");
          await appendPanRow({ aadhaar: data.aadhaar, pan, email: userEmail, txnRef: effectiveTxnRef });
        } catch (e) {
          console.error("[panSearch] sheet append failed:", (e as Error).message);
        }
      }
      return {
        ok: true,
        searchId,
        txnRef: effectiveTxnRef,
        balance: successBalance,
        reused: false,
        status: "success" as const,
        pan,
        tracking,
        source: "api" as const,
      };
    }

    // Non-success → atomic refund
    const reason =
      providerJson?.message ??
      providerJson?.error ??
      `Provider returned non-success (HTTP ${providerStatusCode})`;
    const { data: refundData } = await supabase.rpc("pan_search_refund", {
      p_search_id: searchId,
      p_reason: String(reason).slice(0, 200),
    });
    const refundRow = Array.isArray(refundData) ? refundData[0] : refundData;

    const finalBalance = Number(refundRow?.balance ?? row.balance ?? 0);
    // Fire-and-forget refund receipt (only if it wasn't a no-op duplicate)
    if (!refundRow?.already_refunded) {
      try {
        const { data: srow } = await supabase
          .from("pan_searches")
          .select("amount")
          .eq("id", searchId)
          .maybeSingle();
        const { sendTxEmailForUserId } = await import("@/lib/tx-email.server");
        void sendTxEmailForUserId({
          userId: (context as any).userId,
          kind: "refund",
          amount: Number(srow?.amount ?? 0),
          balance: finalBalance,
          reference: effectiveTxnRef + ":REFUND",
          note: "PAN Finder refund · " + String(reason).slice(0, 80),
        });
      } catch {}
    }
    return {
      ok: false,
      searchId,
      txnRef: effectiveTxnRef,
      balance: finalBalance,
      reused: false,
      status: "rejected" as const,
      message: String(reason).slice(0, 200),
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
    if (!row?.already_refunded) {
      try {
        const { data: srow } = await context.supabase
          .from("pan_searches")
          .select("amount, txn_ref")
          .eq("id", data.searchId)
          .maybeSingle();
        const { sendTxEmailForUserId } = await import("@/lib/tx-email.server");
        void sendTxEmailForUserId({
          userId: (context as any).userId,
          kind: "refund",
          amount: Number(srow?.amount ?? 0),
          balance: Number(row?.balance ?? 0),
          reference: (srow?.txn_ref ?? data.searchId) + ":REFUND",
          note: "Manual refund · " + data.reason.slice(0, 80),
        });
      } catch {}
    }
    return { ok: true, balance: Number(row?.balance ?? 0), alreadyRefunded: !!row?.already_refunded };
  });
