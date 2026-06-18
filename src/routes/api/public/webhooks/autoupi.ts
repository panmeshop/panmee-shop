import { createFileRoute } from "@tanstack/react-router";
import { createHmac, timingSafeEqual } from "crypto";

export const Route = createFileRoute("/api/public/webhooks/autoupi")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.AUTOUPI_WEBHOOK_SECRET;
        if (!secret) {
          console.error("[autoupi] webhook secret not configured");
          return new Response("server_misconfigured", { status: 500 });
        }

        // IMPORTANT: read RAW body before JSON.parse — signature is over raw bytes.
        const raw = await request.text();
        const sigHeader = request.headers.get("x-signature") ?? "";
        const parts = sigHeader.split(",");
        let t = "";
        let v1 = "";
        for (const p of parts) {
          const [k, v] = p.split("=");
          if (k === "t") t = v ?? "";
          else if (k === "v1") v1 = v ?? "";
        }
        if (!t || !v1) return new Response("bad_signature", { status: 401 });

        // Replay protection: 5-minute window.
        const ts = Number(t);
        if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) {
          return new Response("stale", { status: 400 });
        }

        const expected = createHmac("sha256", secret)
          .update(`${t}.${raw}`)
          .digest("hex");

        let a: Buffer;
        let b: Buffer;
        try {
          a = Buffer.from(expected, "hex");
          b = Buffer.from(v1, "hex");
        } catch {
          return new Response("bad_signature", { status: 401 });
        }
        if (a.length !== b.length || !timingSafeEqual(a, b)) {
          return new Response("invalid_signature", { status: 401 });
        }

        let evt: any;
        try {
          evt = JSON.parse(raw);
        } catch {
          return new Response("bad_json", { status: 400 });
        }

        const event = String(evt?.event ?? "");
        const merchantOrderId = String(evt?.merchant_order_id ?? "");
        if (!merchantOrderId) return new Response("missing_order", { status: 400 });

        const { supabaseAdmin } = await import(
          "@/integrations/supabase/client.server"
        );

        try {
          if (event === "payment.success") {
            const paidAt = evt?.paid_at
              ? new Date(evt.paid_at).toISOString()
              : new Date().toISOString();
            const { data: creditResult, error } = await supabaseAdmin.rpc("wallet_topup_credit", {
              p_merchant_order_id: merchantOrderId,
              p_gateway_order_id: String(evt?.order_id ?? ""),
              p_amount: Number(evt?.amount ?? 0),
              p_paid_at: paidAt,
              p_response: evt,
            });
            if (error) {
              console.error("[autoupi] credit failed", error);
              if (error.message?.includes("topup_not_found")) {
                return new Response("ok_unknown_order", { status: 200 });
              }
              return new Response("credit_failed", { status: 500 });
            }

            // Send payment confirmation email — only when this call actually credited the wallet
            // (idempotent: DB returns credited=false on repeat webhooks).
            const row = Array.isArray(creditResult) ? creditResult[0] : creditResult;
            if (row?.credited && row.user_id) {
              try {
                const { data: userRes } = await supabaseAdmin.auth.admin.getUserById(row.user_id);
                const email = userRes?.user?.email;
                if (email) {
                  const { sendBrevoEmail, paymentSuccessHtml } = await import("@/lib/brevo.server");
                  const amount = Number(evt?.amount ?? 0);
                  const txnRef = `AUTOUPI:${String(evt?.order_id ?? merchantOrderId)}`;
                  await sendBrevoEmail({
                    to: email,
                    subject: `Payment received — ₹${amount.toFixed(2)} credited`,
                    html: paymentSuccessHtml({
                      amount,
                      balance: Number(row.balance ?? 0),
                      txnRef,
                      paidAt: new Date(paidAt),
                    }),
                    text: `Your wallet has been credited with ₹${amount.toFixed(2)}. New balance: ₹${Number(row.balance ?? 0).toFixed(2)}. Txn: ${txnRef}.`,
                  });
                }
              } catch (mailErr) {
                console.error("[autoupi] payment email failed", mailErr);
                // Do not fail the webhook on email error — credit already succeeded.
              }
            }
          } else if (event === "payment.failed" || event === "payment.expired") {
            const status = event === "payment.failed" ? "failed" : "expired";
            const { error } = await supabaseAdmin.rpc(
              "wallet_topup_mark_status",
              {
                p_merchant_order_id: merchantOrderId,
                p_status: status,
                p_response: evt,
              },
            );
            if (error) {
              console.error("[autoupi] mark_status failed", error);
              return new Response("mark_failed", { status: 500 });
            }
          } else {
            console.warn("[autoupi] unknown event", event);
          }
        } catch (e) {
          console.error("[autoupi] handler error", e);
          return new Response("error", { status: 500 });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
