import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY_BASE = "https://autoupi.lovable.app";

function originFromRequest(): string {
  const host =
    getRequestHeader("x-forwarded-host") ?? getRequestHeader("host") ?? "";
  const proto =
    getRequestHeader("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : "https://panmee-shop.lovable.app";
}

// Prepare a wallet top-up: insert pending row and return params for the
// AutoUPI popup SDK (which creates the gateway order from the client side).
export const prepareTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { amount: number }) => {
    const amt = Number(input?.amount);
    if (!Number.isFinite(amt) || amt < 1 || amt > 100000) {
      throw new Error("invalid_amount");
    }
    return { amount: Math.round(amt) };
  })
  .handler(async ({ data, context }) => {
    const apiKey = process.env.AUTOUPI_API_KEY;
    if (!apiKey) throw new Error("payment_gateway_not_configured");

    const { data: minRaw } = await (context as any).supabase.rpc("get_min_topup");
    const minAmt = Math.max(1, Math.round(Number(minRaw ?? 1)));
    if (data.amount < minAmt) {
      throw new Error(`min_topup_${minAmt}`);
    }

    const { userId, claims } = context as any;
    const email = (claims?.email as string | undefined) ?? "user@example.com";

    const rand =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "")
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    const merchantOrderId = `topup_${userId.slice(0, 8)}_${rand.slice(0, 16)}`;

    const origin = originFromRequest();
    const successUrl = `${origin}/dashboard/wallet?topup=success&mid=${merchantOrderId}`;
    const failureUrl = `${origin}/dashboard/wallet?topup=failed&mid=${merchantOrderId}`;
    const webhookUrl = `${origin}/api/public/webhooks/autoupi`;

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

    return {
      publicKey: apiKey,
      merchantOrderId,
      amount: data.amount,
      email,
      successUrl,
      failureUrl,
      webhookUrl,
    };
  });

// Create a wallet top-up order on AutoUPI and return the hosted payment URL.
// Kept as a fallback (redirect mode) — popup mode uses prepareTopup instead.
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
    const apiKey = process.env.AUTOUPI_API_KEY;
    if (!apiKey) throw new Error("payment_gateway_not_configured");

    // Enforce admin-defined minimum top-up amount
    const { data: minRaw } = await (context as any).supabase.rpc("get_min_topup");
    const minAmt = Math.max(1, Math.round(Number(minRaw ?? 1)));
    if (data.amount < minAmt) {
      throw new Error(`min_topup_${minAmt}`);
    }

    const { userId, claims } = context as any;
    const email = (claims?.email as string | undefined) ?? "user@example.com";

    const rand =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "")
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    const merchantOrderId = `topup_${userId.slice(0, 8)}_${rand.slice(0, 16)}`;

    const origin = originFromRequest();
    const successUrl = `${origin}/dashboard/wallet?topup=success&mid=${merchantOrderId}`;
    const failureUrl = `${origin}/dashboard/wallet?topup=failed&mid=${merchantOrderId}`;
    const webhookUrl = `${origin}/api/public/webhooks/autoupi`;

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
      resp = await fetch(`${GATEWAY_BASE}/api/public/v1/orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: data.amount,
          merchant_order_id: merchantOrderId,
          success_url: successUrl,
          failure_url: failureUrl,
          webhook_url: webhookUrl,
          customer: { email },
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

    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      console.error("[topup] gateway error", resp.status, body);
      await supabaseAdmin
        .from("wallet_topups")
        .update({
          status: "failed",
          failed_at: new Date().toISOString(),
          response_data: body,
        })
        .eq("merchant_order_id", merchantOrderId);
      throw new Error(
        typeof body?.error === "string"
          ? body.error
          : `payment_gateway_error_${resp.status}`,
      );
    }

    await supabaseAdmin
      .from("wallet_topups")
      .update({
        gateway_order_id: String(body.order_id ?? ""),
        payable_amount: body.payable_amount ?? null,
        payment_url: body.payment_url ?? null,
      })
      .eq("merchant_order_id", merchantOrderId);

    return {
      merchantOrderId,
      orderId: String(body.order_id ?? ""),
      paymentUrl: body.payment_url as string,
      payableAmount: Number(body.payable_amount ?? data.amount),
      expiresAt: body.expires_at as string | undefined,
    };
  });

// Verify a top-up by re-checking the gateway (used by success page).
export const verifyTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { merchantOrderId: string }) => {
    if (!input?.merchantOrderId || typeof input.merchantOrderId !== "string") {
      throw new Error("invalid_input");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const apiKey = process.env.AUTOUPI_API_KEY;
    if (!apiKey) throw new Error("payment_gateway_not_configured");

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

    if (row.gateway_order_id) {
      try {
        const resp = await fetch(
          `${GATEWAY_BASE}/api/public/v1/orders/${row.gateway_order_id}`,
          { headers: { Authorization: `Bearer ${apiKey}` } },
        );
        const body = await resp.json().catch(() => ({}));
        if (resp.ok) {
          const status = String(body?.status ?? row.status);
          const returnedMerchantOrderId = body?.merchant_order_id;
          if (
            returnedMerchantOrderId &&
            String(returnedMerchantOrderId) !== row.merchant_order_id
          ) {
            throw new Error("gateway_order_mismatch");
          }

          if (status === "paid") {
            const { supabaseAdmin } = await import(
              "@/integrations/supabase/client.server"
            );
            const paidAt = body?.paid_at
              ? new Date(body.paid_at).toISOString()
              : new Date().toISOString();
            const { data: creditRows, error: creditError } = await supabaseAdmin.rpc(
              "wallet_topup_credit",
              {
                p_merchant_order_id: row.merchant_order_id,
                p_gateway_order_id: String(body?.order_id ?? row.gateway_order_id),
                p_amount: Number(body?.amount ?? row.amount),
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

            // Real-time receipt email — only on the first successful credit.
            if (credited?.credited) {
              const { sendTopupReceiptForUserId } = await import(
                "@/lib/topup-email.server"
              );
              await sendTopupReceiptForUserId({
                userId: String(credited.user_id ?? (context as any).userId),
                amount: Number(body?.amount ?? row.amount),
                balance: newBalance,
                orderId: row.merchant_order_id,
                paidAt: new Date(paidAt),
              });
            }

            return {
              status: "paid",
              amount: Number(row.amount),
              balance: newBalance,
              gateway: body,
            };
          }

          if (status === "failed" || status === "expired") {
            const { supabaseAdmin } = await import(
              "@/integrations/supabase/client.server"
            );
            const { error: markError } = await supabaseAdmin.rpc(
              "wallet_topup_mark_status",
              {
                p_merchant_order_id: row.merchant_order_id,
                p_status: status,
                p_response: body,
              },
            );
            if (markError) {
              console.error("[topup] mark status failed", markError);
            }
          }

          return {
            status,
            amount: Number(row.amount),
            gateway: body,
          };
        }
      } catch (e) {
        console.error("[topup] verify error", e);
      }
    }
    return { status: row.status as string, amount: Number(row.amount) };
  });
