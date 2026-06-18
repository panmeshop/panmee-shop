import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function clientIp(): string {
  try {
    const xff = getRequestHeader("x-forwarded-for") || "";
    const cf = getRequestHeader("cf-connecting-ip") || "";
    const real = getRequestHeader("x-real-ip") || "";
    const ip = (cf || xff.split(",")[0] || real || "").trim();
    return ip;
  } catch { return ""; }
}

export const recordSignupContext = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { deviceFp?: string; userAgent?: string }) => ({
    deviceFp: (d?.deviceFp || "").slice(0, 128),
    userAgent: (d?.userAgent || "").slice(0, 512),
  }))
  .handler(async ({ data, context }) => {
    const ip = clientIp();
    const { error } = await (context as any).supabase.rpc("record_signup_context", {
      p_device_fp: data.deviceFp,
      p_user_agent: data.userAgent,
      p_ip: ip,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getReferralSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await (context as any).supabase.rpc("get_my_referral_summary");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      code: (row?.code as string) || "",
      rewardAmount: Number(row?.reward_amount ?? 0),
      totalSignups: Number(row?.total_signups ?? 0),
      totalPaid: Number(row?.total_paid ?? 0),
      totalPending: Number(row?.total_pending ?? 0),
      totalEarned: Number(row?.total_earned ?? 0),
    };
  });

export const listReferrals = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await (context as any).supabase.rpc("list_my_referrals");
    if (error) throw new Error(error.message);
    return { items: (data ?? []) as Array<{
      id: string;
      referred_name: string;
      referred_email: string;
      status: string;
      reward_amount: number | null;
      created_at: string;
      paid_at: string | null;
    }> };
  });
