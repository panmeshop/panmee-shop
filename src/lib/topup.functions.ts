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

// Create a wallet top-up order on AutoUPI and return the hosted payment URL.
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

    const { supabase, userId, claims } = context as any;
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

    // 1) Record intent in our DB first (admin client; user-scoped row).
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

    // 2) Create gateway order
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
      throw new Error("payment_gateway_unreachable");
    }

    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      console.error("[topup] gateway error", resp.status, body);
      throw new Error(
        typeof body?.error === "string"
          ? body.error
          : `payment_gateway_error_${resp.status}`,
      );
    }

    // 3) Persist gateway fields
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
          return {
            status: (body?.status as string) ?? row.status,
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
