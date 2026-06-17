// Server-only notification helpers. Looks up the user's WhatsApp number from
// the `profiles` table (preferred) or auth.users metadata (fallback) and
// dispatches branded messages via TezSender.

import {
  sendWhatsAppText,
  otpTemplate,
  topupSuccessTemplate,
  lowBalanceTemplate,
} from "./whatsapp.server";

export const LOW_BALANCE_THRESHOLD = 50;

async function getAdmin() {
  const mod = await import("@/integrations/supabase/client.server");
  return mod.supabaseAdmin;
}

async function findPhoneByUserId(userId: string): Promise<string | null> {
  const admin = await getAdmin();
  const { data } = await admin
    .from("profiles")
    .select("phone")
    .eq("user_id", userId)
    .maybeSingle();
  if (data?.phone) return data.phone;
  // Fallback: auth metadata
  try {
    const { data: u } = await admin.auth.admin.getUserById(userId);
    const mobile = (u?.user?.user_metadata as any)?.mobile;
    if (mobile && /^\d{10}$/.test(String(mobile))) return "91" + mobile;
  } catch { /* ignore */ }
  return null;
}

async function findPhoneByEmail(email: string): Promise<{
  phone: string | null;
  userId: string | null;
}> {
  const admin = await getAdmin();
  // Look up user via auth admin (small project — paginated list is acceptable)
  try {
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    const user = data?.users.find((u) => (u.email ?? "").toLowerCase() === email.toLowerCase());
    if (!user) return { phone: null, userId: null };
    const phone = await findPhoneByUserId(user.id);
    return { phone, userId: user.id };
  } catch {
    return { phone: null, userId: null };
  }
}

export async function notifyOtpByWhatsApp(
  email: string,
  code: string,
  purpose: "login" | "reset",
): Promise<void> {
  try {
    const { phone } = await findPhoneByEmail(email);
    if (!phone) return; // silent — email channel still works
    await sendWhatsAppText(phone, otpTemplate(code, purpose));
  } catch (e) {
    console.error("[notify] otp WA failed", e);
  }
}

export async function notifyTopupSuccess(opts: {
  userId: string;
  amount: number;
  balance: number;
  txnRef?: string | null;
}): Promise<void> {
  try {
    const phone = await findPhoneByUserId(opts.userId);
    if (!phone) return;
    await sendWhatsAppText(
      phone,
      topupSuccessTemplate({ amount: opts.amount, balance: opts.balance, txnRef: opts.txnRef ?? null }),
    );
  } catch (e) {
    console.error("[notify] topup WA failed", e);
  }
}

/**
 * Fires a low-balance WhatsApp once per "drop below threshold" transition.
 * - If balance < threshold and the wallet's low_balance_notified flag is false:
 *     → send WA, set flag = true
 * - If balance >= threshold and the flag is true:
 *     → reset flag = false (so the next drop re-arms the alert)
 */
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
      const phone = await findPhoneByUserId(opts.userId);
      // Mark as notified even if phone missing, so we don't keep retrying
      await admin.from("wallets").update({ low_balance_notified: true }).eq("user_id", opts.userId);
      if (phone) {
        await sendWhatsAppText(
          phone,
          lowBalanceTemplate({ balance: opts.balance, threshold: LOW_BALANCE_THRESHOLD }),
        );
      }
    } else if (opts.balance >= LOW_BALANCE_THRESHOLD && wallet.low_balance_notified) {
      await admin.from("wallets").update({ low_balance_notified: false }).eq("user_id", opts.userId);
    }
  } catch (e) {
    console.error("[notify] low-balance check failed", e);
  }
}
