import { createFileRoute } from "@tanstack/react-router";

const GATEWAY_BASE = "https://www.panmanagerai.in";

function ddmmyyyy(d: Date): string {
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export const Route = createFileRoute("/api/public/webhooks/panmanager")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env.PANMANAGER_API_KEY;
        const apiSecret = process.env.PANMANAGER_API_SECRET;
        if (!apiKey || !apiSecret) {
          console.error("[panmanager] gateway credentials not configured");
          return new Response("server_misconfigured", { status: 500 });
        }

        // Parse form-urlencoded body (fallback to JSON if provider posts JSON).
        const raw = await request.text();
        const params: Record<string, string> = {};
        try {
          const p = new URLSearchParams(raw);
          p.forEach((v, k) => (params[k] = v));
          if (Object.keys(params).length === 0 && raw.trim().startsWith("{")) {
            Object.assign(params, JSON.parse(raw));
          }
        } catch {
          // ignore
        }

        const clientTxnId = String(params.client_txn_id ?? "");
        if (!clientTxnId) return new Response("missing_order", { status: 400 });

        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );

        // Load the top-up row (need created_at for status query, and short-circuit if already paid).
        const { data: row, error: rowErr } = await supabaseAdmin
          .from("wallet_topups")
          .select("id, merchant_order_id, amount, status, created_at, gateway_order_id")
          .eq("merchant_order_id", clientTxnId)
          .maybeSingle();
        if (rowErr) {
          console.error("[panmanager] lookup failed", rowErr);
          return new Response("lookup_failed", { status: 500 });
        }
        if (!row) {
          return new Response("ok_unknown_order", { status: 200 });
        }
        if (row.status === "paid") {
          return new Response("ok_already_paid", { status: 200 });
        }

        // Verify against gateway status API — do not trust webhook body alone.
        let gwBody: any = null;
        try {
          const txnDate = ddmmyyyy(new Date(row.created_at));
          const url = new URL(`${GATEWAY_BASE}/service-api/v1/upi-gateway/qr/status`);
          url.searchParams.set("client_txn_id", clientTxnId);
          url.searchParams.set("txn_date", txnDate);
          const resp = await fetch(url.toString(), {
            method: "GET",
            headers: { "x-api-key": apiKey, "x-api-secret": apiSecret },
          });
          gwBody = await resp.json().catch(() => ({}));
          if (!resp.ok || !gwBody?.status || !gwBody?.data) {
            console.error("[panmanager] status verify failed", resp.status, gwBody);
            return new Response("verify_failed", { status: 500 });
          }
        } catch (e) {
          console.error("[panmanager] verify error", e);
          return new Response("verify_error", { status: 500 });
        }

        const gwStatus = String(gwBody.data.status ?? "").toUpperCase();

        try {
          if (gwStatus === "PAID") {
            const paidAt = new Date().toISOString();
            const { error } = await supabaseAdmin.rpc("wallet_topup_credit", {
              p_merchant_order_id: clientTxnId,
              p_gateway_order_id: String(gwBody.data.order_id ?? row.gateway_order_id ?? ""),
              p_amount: Number(gwBody.data.amount ?? row.amount),
              p_paid_at: paidAt,
              p_response: gwBody,
            });
            if (error) {
              console.error("[panmanager] credit failed", error);
              return new Response("credit_failed", { status: 500 });
            }
          } else if (gwStatus === "FAILED" || gwStatus === "EXPIRED" || gwStatus === "CLOSED") {
            const mapped = gwStatus === "EXPIRED" ? "expired" : "failed";
            const { error } = await supabaseAdmin.rpc("wallet_topup_mark_status", {
              p_merchant_order_id: clientTxnId,
              p_status: mapped,
              p_response: gwBody,
            });
            if (error) {
              console.error("[panmanager] mark_status failed", error);
              return new Response("mark_failed", { status: 500 });
            }
          } else {
            // PENDING / GENERATED / SCANNING — nothing to do yet.
            return new Response("ok_pending", { status: 200 });
          }
        } catch (e) {
          console.error("[panmanager] handler error", e);
          return new Response("error", { status: 500 });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
