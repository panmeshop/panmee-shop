// Server-only notification helpers.
import {
  sendWhatsAppText,
  otpTemplate,
  topupSuccessTemplate,
  topupFailedTemplate,
  lowBalanceTemplate,
  maskPhone,
} from "./whatsapp.server";

export const LOW_BALANCE_THRESHOLD = 50;

async function getAdmin() {
  const mod = await import("@/integrations/supabase/client.server");
  return mod.supabaseAdmin;
}

export async function findProfileByUserId(
  userId: string,
): Promise<{ phone: string | null; name: string | null }> {
  const admin = await getAdmin();
  const { data } = await admin
    .from("profiles")
    .select("phone, full_name")
    .eq("user_id", userId)
    .maybeSingle();
  let phone = data?.phone ?? null;
  let name = data?.full_name ?? null;
  if (!phone || !name) {
    try {
      const { data: u } = await admin.auth.admin.getUserById(userId);
      const meta = (u?.user?.user_metadata as any) ?? {};
      if (!name) name = meta.full_name ?? null;
      if (!phone) {
        const mobile = meta.mobile;
        if (mobile && /^\d{10}$/.test(String(mobile))) phone = "91" + mobile;
      }
    } catch { /* ignore */ }
  }
  return { phone, name };
}

export async function findProfileByEmail(
  email: string,
): Promise<{ phone: string | null; name: string | null; userId: string | null }> {
  const admin = await getAdmin();
  try {
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const user = data?.users.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase());
    if (!user) return { phone: null, name: null, userId: null };
    const { phone, name } = await findProfileByUserId(user.id);
    return { phone, name: name ?? (user.user_metadata as any)?.full_name ?? null, userId: user.id };
  } catch {
    return { phone: null, name: null, userId: null };
  }
}

/** Lightweight phone mask lookup for OTP UI hint. */
export async function getMaskedPhoneForEmail(email: string): Promise<string | null> {
  const { phone } = await findProfileByEmail(email);
  return maskPhone(phone);
}

export async function notifyOtpByWhatsApp(
  email: string,
  code: string,
  _purpose: "login" | "reset",
): Promise<void> {
  try {
    const { phone, name } = await findProfileByEmail(email);
    if (!phone) return;
    await sendWhatsAppText(phone, otpTemplate({ name, code }));
  } catch (e) {
    console.error("[notify] otp WA failed", e);
  }
}

export async function notifyTopupSuccess(opts: {
  userId: string;
  amount: number;
  previousBalance: number;
  currentBalance: number;
}): Promise<void> {
  try {
    const { phone, name } = await findProfileByUserId(opts.userId);
    if (!phone) return;
    await sendWhatsAppText(
      phone,
      topupSuccessTemplate({
        name,
        amount: opts.amount,
        previousBalance: opts.previousBalance,
        currentBalance: opts.currentBalance,
      }),
    );
  } catch (e) {
    console.error("[notify] topup success WA failed", e);
  }
}

export async function notifyTopupFailed(opts: {
  userId: string;
  amount: number;
  balance: number;
}): Promise<void> {
  try {
    const { phone, name } = await findProfileByUserId(opts.userId);
    if (!phone) return;
    await sendWhatsAppText(
      phone,
      topupFailedTemplate({ name, amount: opts.amount, balance: opts.balance }),
    );
  } catch (e) {
    console.error("[notify] topup failed WA failed", e);
  }
}

export async function checkAndNotifyLowBalance(opts: {
  userId: string;
  balance: number;
}): Promise<void> {
  try {
    const admin = await getAdmin();
    const { data: wallet } = await admin
      .from("wallets")
      .select("low_balance_notified")
      .eq("user_id", opts.userId)
      .maybeSingle();
    if (!wallet) return;

    if (opts.balance < LOW_BALANCE_THRESHOLD && !wallet.low_balance_notified) {
      const { phone, name } = await findProfileByUserId(opts.userId);
      await admin.from("wallets").update({ low_balance_notified: true }).eq("user_id", opts.userId);
      if (phone) {
        await sendWhatsAppText(
          phone,
          lowBalanceTemplate({ name, balance: opts.balance, threshold: LOW_BALANCE_THRESHOLD }),
        );
      }
    } else if (opts.balance >= LOW_BALANCE_THRESHOLD && wallet.low_balance_notified) {
      await admin.from("wallets").update({ low_balance_notified: false }).eq("user_id", opts.userId);
    }
  } catch (e) {
    console.error("[notify] low-balance check failed", e);
  }
}
