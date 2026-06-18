import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(ctx: any) {
  const { data, error } = await ctx.supabase.rpc("has_role", {
    _user_id: ctx.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message || "role_check_failed");
  if (!data) throw new Error("forbidden");
}

export const adminCheck = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await (context as any).supabase.rpc("has_role", {
      _user_id: (context as any).userId,
      _role: "admin",
    });
    return { isAdmin: !!data };
  });

export const adminListUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { search?: string }) => ({ search: (d?.search ?? "").slice(0, 100) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: rows, error } = await (context as any).supabase.rpc("admin_list_users", {
      p_search: data.search || null,
    });
    if (error) throw new Error(error.message);
    return { users: rows ?? [] };
  });

export const adminAdjustWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; amount: number; type: "credit" | "debit"; note?: string }) => {
    if (!d?.userId) throw new Error("invalid_user");
    const amt = Number(d.amount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 1000000) throw new Error("invalid_amount");
    if (d.type !== "credit" && d.type !== "debit") throw new Error("invalid_type");
    return { userId: d.userId, amount: Math.round(amt * 100) / 100, type: d.type, note: (d.note || "").slice(0, 200) };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: rows, error } = await (context as any).supabase.rpc("admin_wallet_adjust", {
      p_user_id: data.userId,
      p_amount: data.amount,
      p_type: data.type,
      p_note: data.note,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("insufficient_balance")) throw new Error("User ke pass itna balance nahi hai");
      if (msg.includes("forbidden")) throw new Error("Sirf admin allowed hai");
      throw new Error(msg || "Adjust failed");
    }
    const row = Array.isArray(rows) ? rows[0] : rows;
    return { balance: Number(row?.balance ?? 0) };
  });

export const adminGetPanCharge = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("get_pan_charge");
    if (error) throw new Error(error.message);
    return { amount: Number(data ?? 100) };
  });

export const adminSetPanCharge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { amount: number }) => {
    const a = Number(d?.amount);
    if (!Number.isFinite(a) || a <= 0 || a > 100000) throw new Error("invalid_amount");
    return { amount: Math.round(a * 100) / 100 };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_pan_charge", {
      p_amount: data.amount,
    });
    if (error) throw new Error(error.message);
    return { amount: Number(res ?? data.amount) };
  });

export const adminGetMinTopup = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("get_min_topup");
    if (error) throw new Error(error.message);
    return { amount: Number(data ?? 1) };
  });

export const adminSetMinTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { amount: number }) => {
    const a = Number(d?.amount);
    if (!Number.isFinite(a) || a < 1 || a > 100000) throw new Error("invalid_amount");
    return { amount: Math.round(a * 100) / 100 };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_min_topup", {
      p_amount: data.amount,
    });
    if (error) throw new Error(error.message);
    return { amount: Number(res ?? data.amount) };
  });

export const adminGetReferralReward = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("get_referral_reward");
    if (error) throw new Error(error.message);
    return { amount: Number(data ?? 10) };
  });

export const adminSetReferralReward = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { amount: number }) => {
    const a = Number(d?.amount);
    if (!Number.isFinite(a) || a < 0 || a > 100000) throw new Error("invalid_amount");
    return { amount: Math.round(a * 100) / 100 };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_referral_reward", {
      p_amount: data.amount,
    });
    if (error) throw new Error(error.message);
    return { amount: Number(res ?? data.amount) };
  });
