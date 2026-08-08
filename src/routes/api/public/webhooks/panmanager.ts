import { createFileRoute } from "@tanstack/react-router";

// PanManagerAi UPI Gateway webhook (application/x-www-form-urlencoded).
// This gateway sends no signature, so the payload is NOT trusted: we only take
// client_txn_id from it and re-verify the order with the gateway status API
// before crediting. Amount always comes from our own DB row.
export const Route = createFileRoute("/api/public/webhooks/panmanager")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let clientTxnId = "";
        try {
          const ct = request.headers.get("content-type") ?? "";
          if (ct.includes("application/json")) {
            const j: any = await request.json();
            clientTxnId = String(j?.client_txn_id ?? "");
          } else {
            const form = await request.formData();
            clientTxnId = String(form.get("client_txn_id") ?? "");
          }
        } catch (e) {
          console.error("[panmanager] bad body", e);
          return new Response("bad_body", { status: 400 });
        }

        if (!clientTxnId) return new Response("missing_order", { status: 400 });

        try {
          const { settlePanmanagerTopup } = await import("@/lib/topup.server");
          const res = await settlePanmanagerTopup(clientTxnId);
          console.log("[panmanager] settled", clientTxnId, res.status);
        } catch (e: any) {
          if (String(e?.message ?? "").includes("topup_not_found")) {
            return new Response("ok_unknown_order", { status: 200 });
          }
          console.error("[panmanager] handler error", e);
          return new Response("error", { status: 500 });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
