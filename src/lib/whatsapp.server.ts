// Server-only TezSender WhatsApp sender + branded message templates.
// Never import this from client-reachable modules at top-level — use
// `await import("@/lib/whatsapp.server")` inside server-fn / route handlers.

const ENDPOINT = "https://tezsender.in/api/send-text";
const BRAND_NAME = "Panme Shop";
const BRAND_SITE = "https://panme.shop";

function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return null;
  // Already country-coded India (12 digits starting with 91)
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  // Bare 10-digit Indian mobile
  if (digits.length === 10) return "91" + digits;
  // Any other already-international form
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

export async function sendWhatsAppText(
  toRaw: string | null | undefined,
  message: string,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.TEZSENDER_API_KEY;
  if (!apiKey) {
    console.warn("[whatsapp] TEZSENDER_API_KEY not configured — skipping send");
    return { ok: false, skipped: true, error: "not_configured" };
  }
  const number = normalizePhone(toRaw);
  if (!number) {
    console.warn("[whatsapp] missing/invalid phone — skipping");
    return { ok: false, skipped: true, error: "invalid_phone" };
  }
  const url =
    `${ENDPOINT}?api_key=${encodeURIComponent(apiKey)}` +
    `&number=${encodeURIComponent(number)}` +
    `&msg=${encodeURIComponent(message)}`;
  try {
    const resp = await fetch(url, { method: "GET" });
    const text = await resp.text();
    let body: any = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text }; }
    if (!resp.ok || body?.status === false) {
      console.error("[whatsapp] send failed", resp.status, body);
      return { ok: false, error: body?.message || `http_${resp.status}` };
    }
    return { ok: true };
  } catch (e: any) {
    console.error("[whatsapp] network error", e);
    return { ok: false, error: e?.message || "network_error" };
  }
}

// ───────────────────────────────────────────────────────────────────────────
// Branded templates
// ───────────────────────────────────────────────────────────────────────────

const HR = "━━━━━━━━━━━━━━━━━━━━";

export function otpTemplate(code: string, purpose: "login" | "reset"): string {
  const title = purpose === "login" ? "Login Verification" : "Password Reset";
  return (
`🔐 *${BRAND_NAME} — ${title}*
${HR}
Your one-time code is:

       *${code}*

⏱ Valid for *10 minutes*
🔒 Do *NOT* share this code with anyone.

If you didn't request this, please ignore this message.
${HR}
${BRAND_SITE}`
  );
}

export function topupSuccessTemplate(opts: {
  amount: number;
  balance: number;
  txnRef?: string | null;
}): string {
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
  return (
`✅ *Wallet Top-Up Successful*
${HR}
💰 Amount credited:  *₹${fmt(opts.amount)}*
🏦 New balance:        *₹${fmt(opts.balance)}*
${opts.txnRef ? `🧾 Txn Ref:  \`${opts.txnRef}\`\n` : ""}🕒 ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
${HR}
Thank you for using *${BRAND_NAME}* 🙏
${BRAND_SITE}`
  );
}

export function lowBalanceTemplate(opts: {
  balance: number;
  threshold: number;
}): string {
  const fmt = (n: number) =>
    new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
  return (
`⚠️ *Low Wallet Balance Alert*
${HR}
Your wallet balance has dropped below *₹${fmt(opts.threshold)}*.

🏦 Current balance:  *₹${fmt(opts.balance)}*

Top up now to keep using PAN Finder without interruption.
${HR}
👉 ${BRAND_SITE}/dashboard/wallet
— *${BRAND_NAME}*`
  );
}
