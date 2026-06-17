// Server-only TezSender WhatsApp sender + clean branded templates.
// Never import this from client-reachable modules at top-level — use
// `await import("@/lib/whatsapp.server")` inside server-fn / route handlers.

const ENDPOINT = "https://tezsender.in/api/send-text";
const BRAND_NAME = "Panme Shop";

export function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  if (digits.length === 10) return "91" + digits;
  if (digits.length >= 11 && digits.length <= 15) return digits;
  return null;
}

/** Return last-4 mask like "+91 ****3921" for a normalized phone. */
export function maskPhone(raw?: string | null): string | null {
  const n = normalizePhone(raw);
  if (!n) return null;
  const last4 = n.slice(-4);
  return `+91 ****${last4}`;
}

export async function sendWhatsAppText(
  toRaw: string | null | undefined,
  message: string,
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const apiKey = process.env.TEZSENDER_API_KEY;
  if (!apiKey) return { ok: false, skipped: true, error: "not_configured" };
  const number = normalizePhone(toRaw);
  if (!number) return { ok: false, skipped: true, error: "invalid_phone" };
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
// Clean, professional templates
// ───────────────────────────────────────────────────────────────────────────

function firstName(name?: string | null): string {
  if (!name) return "Customer";
  return String(name).trim().split(/\s+/)[0] || "Customer";
}

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);

export function otpTemplate(opts: {
  name?: string | null;
  code: string;
}): string {
  return `Dear ${firstName(opts.name)},

Your OTP is ${opts.code}.
Do not share this code with anyone.

— Team ${BRAND_NAME}`;
}

export function topupSuccessTemplate(opts: {
  name?: string | null;
  amount: number;
  previousBalance: number;
  currentBalance: number;
}): string {
  return `Dear ${firstName(opts.name)},

Your wallet top-up of ₹${inr(opts.amount)} was *successful*.

Previous balance: ₹${inr(opts.previousBalance)}
Current balance: ₹${inr(opts.currentBalance)}

— Team ${BRAND_NAME}`;
}

export function topupFailedTemplate(opts: {
  name?: string | null;
  amount: number;
  balance: number;
}): string {
  return `Dear ${firstName(opts.name)},

Your wallet top-up of ₹${inr(opts.amount)} *failed*.
No amount has been deducted from your wallet.

Current balance: ₹${inr(opts.balance)}

— Team ${BRAND_NAME}`;
}

export function lowBalanceTemplate(opts: {
  name?: string | null;
  balance: number;
  threshold: number;
}): string {
  return `Dear ${firstName(opts.name)},

Your wallet balance is low.
Current balance: ₹${inr(opts.balance)} (below ₹${inr(opts.threshold)}).

Please top up to continue using PAN Finder.

— Team ${BRAND_NAME}`;
}
