import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY_BASE = "https://www.panmanagerai.in";


function ddmmyyyy(d: Date): string {
  const dd = String(d.getUTCDate()).padStart(2, "0");
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = d.getUTCFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

// Create a wallet top-up order on PanManagerAI UPI Gateway and return the hosted payment URL.
export const createTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { amount: number }) => {
    const amt = Number(input?.amount);
    if (!Number.isFinite(amt) || amt < 1 || amt > 100000) {
      throw new Error("invalid_amount");
    }
    return { amount: Math.round(amt) };
  })
  .handler(async ({ data, context }) => {
    const apiKey = process.env.PANMANAGER_API_KEY;
    const apiSecret = process.env.PANMANAGER_API_SECRET;
    if (!apiKey || !apiSecret) throw new Error("payment_gateway_not_configured");

    // Enforce admin-defined minimum top-up amount
    const { data: minRaw } = await (context as any).supabase.rpc("get_min_topup");
    const minAmt = Math.max(1, Math.round(Number(minRaw ?? 1)));
    if (data.amount < minAmt) {
      throw new Error(`min_topup_${minAmt}`);
    }

    const { userId, claims } = context as any;
    const email = (claims?.email as string | undefined) ?? "user@example.com";

    // Fetch profile for name/phone
    const { data: prof } = await (context as any).supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("user_id", userId)
      .maybeSingle();
    const customerName = (prof?.full_name as string | undefined) || email.split("@")[0] || "Customer";
    const rawPhone = String(prof?.phone ?? "").replace(/\D/g, "");
    const customerMobile = rawPhone.length >= 10 ? rawPhone.slice(-10) : "9999999999";

    const rand =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "")
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    const merchantOrderId = `topup_${userId.slice(0, 8)}_${rand.slice(0, 16)}`;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: insertErr } = await supabaseAdmin
      .from("wallet_topups")
      .insert({
        user_id: userId,
        merchant_order_id: merchantOrderId,
        amount: data.amount,
        status: "pending",
      });
    if (insertErr) {
      console.error("[topup] insert failed", insertErr);
      throw new Error("topup_create_failed");
    }

    let resp: Response;
    try {
      resp = await fetch(`${GATEWAY_BASE}/service-api/v1/upi-gateway/qr/create`, {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "x-api-secret": apiSecret,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_txn_id: merchantOrderId,
          amount: String(data.amount),
          customer_name: customerName,
          customer_mobile: customerMobile,
          udf1: userId.slice(0, 25),
          webhookUrl: "https://panme.shop/api/public/webhooks/panmanager",
          redirect_url: `https://panme.shop/dashboard/wallet?topup=success&mid=${merchantOrderId}`,
        }),

      });
    } catch (e) {
      console.error("[topup] gateway network error", e);
      await supabaseAdmin
        .from("wallet_topups")
        .update({
          status: "failed",
          failed_at: new Date().toISOString(),
          response_data: { error: "payment_gateway_unreachable" },
        })
        .eq("merchant_order_id", merchantOrderId);
      throw new Error("payment_gateway_unreachable");
    }

    const body = await resp.json().catch(() => ({} as any));
    if (!resp.ok || !body?.status || !body?.data?.payment_url) {
      console.error("[topup] gateway error", {
        url: `${GATEWAY_BASE}/service-api/v1/upi-gateway/qr/create`,
        status: resp.status,
        body,
      });
      await supabaseAdmin
        .from("wallet_topups")
        .update({
          status: "failed",
          failed_at: new Date().toISOString(),
          response_data: body,
        })
        .eq("merchant_order_id", merchantOrderId);
      const gatewayMsg =
        (typeof body?.message === "string" && body.message) ||
        (typeof body?.msg === "string" && body.msg) ||
        `payment_gateway_error_${resp.status}`;
      const missingFields = Array.isArray(body?.missingFields) ? body.missingFields.map(String) : [];
      if (missingFields.includes("webhookUrl")) {
        throw new Error(
          "Payment gateway setup incomplete: webhook URL is missing in the PanManagerAI API Client dashboard. Set it to https://panme.shop/api/public/webhooks/panmanager",
        );
      }
      const missing = missingFields.length ? ` (missing: ${missingFields.join(", ")})` : "";
      throw new Error(`${gatewayMsg}${missing}`);
    }

    const orderId = String(body.data.order_id ?? "");
    const paymentUrl = String(body.data.payment_url);

    await supabaseAdmin
      .from("wallet_topups")
      .update({
        gateway_order_id: orderId,
        payable_amount: data.amount,
        payment_url: paymentUrl,
      })
      .eq("merchant_order_id", merchantOrderId);

    return {
      merchantOrderId,
      orderId,
      paymentUrl,
      payableAmount: data.amount,
    };
  });

// Verify a top-up by re-checking the gateway (used by success page + webhook).
export const verifyTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { merchantOrderId: string }) => {
    if (!input?.merchantOrderId || typeof input.merchantOrderId !== "string") {
      throw new Error("invalid_input");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const apiKey = process.env.PANMANAGER_API_KEY;
    const apiSecret = process.env.PANMANAGER_API_SECRET;
    if (!apiKey || !apiSecret) throw new Error("payment_gateway_not_configured");

    const { supabase, userId } = context as any;
    const { data: row, error } = await supabase
      .from("wallet_topups")
      .select("*")
      .eq("merchant_order_id", data.merchantOrderId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    if (!row) throw new Error("topup_not_found");

    if (row.status === "paid") {
      return { status: "paid", amount: Number(row.amount) };
    }

    try {
      const txnDate = ddmmyyyy(new Date(row.created_at));
      const url = new URL(`${GATEWAY_BASE}/service-api/v1/upi-gateway/qr/status`);
      url.searchParams.set("client_txn_id", row.merchant_order_id);
      url.searchParams.set("txn_date", txnDate);
      const resp = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
          "x-api-secret": apiSecret,
        },
      });
      const body = await resp.json().catch(() => ({} as any));
      if (resp.ok && body?.status && body?.data) {
        const gwStatus = String(body.data.status ?? "").toUpperCase();

        if (gwStatus === "PAID") {
          const { supabaseAdmin } = await import(
            "@/integrations/supabase/client.server"
          );
          const paidAt = new Date().toISOString();
          const { data: creditRows, error: creditError } = await supabaseAdmin.rpc(
            "wallet_topup_credit",
            {
              p_merchant_order_id: row.merchant_order_id,
              p_gateway_order_id: String(body.data.order_id ?? row.gateway_order_id ?? ""),
              p_amount: Number(body.data.amount ?? row.amount),
              p_paid_at: paidAt,
              p_response: body,
            },
          );
          if (creditError) {
            console.error("[topup] wallet credit failed", creditError);
            throw new Error("wallet_credit_failed");
          }
          const credited = Array.isArray(creditRows) ? creditRows[0] : null;
          const newBalance = credited?.balance != null ? Number(credited.balance) : undefined;
          return {
            status: "paid",
            amount: Number(row.amount),
            balance: newBalance,
            gateway: body,
          };
        }

        if (gwStatus === "FAILED" || gwStatus === "EXPIRED" || gwStatus === "CLOSED") {
          const mapped = gwStatus === "EXPIRED" ? "expired" : "failed";
          const { supabaseAdmin } = await import(
            "@/integrations/supabase/client.server"
          );
          const { error: markError } = await supabaseAdmin.rpc(
            "wallet_topup_mark_status",
            {
              p_merchant_order_id: row.merchant_order_id,
              p_status: mapped,
              p_response: body,
            },
          );
          if (markError) {
            console.error("[topup] mark status failed", markError);
          }
          return { status: mapped, amount: Number(row.amount), gateway: body };
        }

        return { status: row.status as string, amount: Number(row.amount), gateway: body };
      }
    } catch (e) {
      console.error("[topup] verify error", e);
    }
    return { status: row.status as string, amount: Number(row.amount) };
  });
