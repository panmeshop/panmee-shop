// Real-time transactional email for every wallet movement (credit / debit / refund).
// One email per transaction, per user. Branded as "Panme Shop" with a subtle
// footer attributing the operating company (CashMax Solutions) — similar to
// how Paytm is operated by One97 Communications.

const BRAND_NAME = "Panme Shop";
const BRAND_DOMAIN = "panme.shop";
const COMPANY_LINE = "Panme Shop is a service operated by CashMax Solutions.";

export type TxKind = "credit" | "debit" | "refund";

function fmtAmount(n: number) {
  return n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d: Date) {
  return d.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function titleFor(kind: TxKind) {
  if (kind === "credit") return "Wallet topped up";
  if (kind === "refund") return "Refund processed";
  return "Wallet debit";
}

function accentFor(kind: TxKind) {
  // refund/credit → green, debit → slate (neutral, non-alarming)
  if (kind === "debit") return { bg: "#0f172a", soft: "#f1f5f9", border: "#e2e8f0", text: "#0f172a", sign: "−" };
  return { bg: "#0f5d4a", soft: "#f3faf6", border: "#c7e3d6", text: "#0f5d4a", sign: "+" };
}

function buildHtml(opts: {
  kind: TxKind;
  amount: number;
  balance?: number;
  reference: string;
  note?: string;
  occurredAt: Date;
}) {
  const { kind, amount, balance, reference, note, occurredAt } = opts;
  const a = accentFor(kind);
  const title = titleFor(kind);
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f6f5;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
  <div style="max-width:560px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3ebe8;">
    <div style="background:linear-gradient(135deg,${a.bg},${a.text} 60%,${a.bg});padding:24px 28px;color:#fff;">
      <div style="font-size:12px;letter-spacing:.16em;opacity:.85;">${BRAND_NAME.toUpperCase()}</div>
      <div style="font-size:22px;font-weight:800;margin-top:6px;">${title}</div>
      <div style="font-size:13px;margin-top:4px;opacity:.85;">${fmtDate(occurredAt)}</div>
    </div>
    <div style="padding:26px 28px;">
      <p style="color:#334155;font-size:15px;margin:0 0 18px;">Here are the details of your recent ${BRAND_NAME} wallet activity.</p>
      <div style="background:${a.soft};border:1px solid ${a.border};border-radius:14px;padding:18px 22px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="color:#475569;font-size:13px;">Amount</span>
          <span style="color:${a.text};font-size:22px;font-weight:800;">${a.sign}&#8377;${fmtAmount(amount)}</span>
        </div>
        ${balance != null ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="color:#475569;font-size:13px;">Available balance</span>
          <span style="color:#0f172a;font-size:15px;font-weight:700;">&#8377;${fmtAmount(balance)}</span>
        </div>` : ""}
        ${note ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="color:#475569;font-size:13px;">Note</span>
          <span style="color:#0f172a;font-size:13px;max-width:60%;text-align:right;">${note}</span>
        </div>` : ""}
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="color:#475569;font-size:13px;">Reference</span>
          <span style="color:#0f172a;font-size:13px;font-family:ui-monospace,Menlo,Consolas,monospace;">${reference}</span>
        </div>
      </div>
      <p style="color:#64748b;font-size:13px;margin:18px 0 0;">Keep this email for your records. If you didn&rsquo;t initiate this, please contact our support team right away.</p>
    </div>
    <div style="padding:14px 28px;background:#f8faf9;color:#64748b;font-size:12px;border-top:1px solid #eef2f0;line-height:1.55;">
      &copy; ${new Date().getFullYear()} ${BRAND_NAME} &middot; ${BRAND_DOMAIN}
      <div style="margin-top:4px;color:#94a3b8;font-size:11px;">${COMPANY_LINE}</div>
    </div>
  </div></body></html>`;
}

export async function sendTxEmail(opts: {
  toEmail: string;
  kind: TxKind;
  amount: number;
  balance?: number;
  reference: string;
  note?: string;
  occurredAt?: Date;
}) {
  const occurredAt = opts.occurredAt ?? new Date();
  try {
    const { sendViaHostinger } = await import("@/lib/email/hostinger-smtp.server");
    const subject = `${BRAND_NAME} · ${titleFor(opts.kind)} · ${opts.reference}`;
    const a = accentFor(opts.kind);
    const text = `${titleFor(opts.kind)}\nAmount: ${a.sign}₹${fmtAmount(opts.amount)}${opts.balance != null ? `\nAvailable balance: ₹${fmtAmount(opts.balance)}` : ""}${opts.note ? `\nNote: ${opts.note}` : ""}\nReference: ${opts.reference}\nDate: ${fmtDate(occurredAt)}\n\n— ${BRAND_NAME}\n${COMPANY_LINE}`;
    await sendViaHostinger({
      to: opts.toEmail,
      fromName: BRAND_NAME,
      subject,
      html: buildHtml({
        kind: opts.kind,
        amount: opts.amount,
        balance: opts.balance,
        reference: opts.reference,
        note: opts.note,
        occurredAt,
      }),
      text,
    });
  } catch (e) {
    console.error("[tx-email] send failed", e);
  }
}

export async function sendTxEmailForUserId(opts: {
  userId: string;
  kind: TxKind;
  amount: number;
  balance?: number;
  reference: string;
  note?: string;
  occurredAt?: Date;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(opts.userId);
    if (error || !data?.user?.email) {
      console.warn("[tx-email] no email for user", opts.userId, error);
    } else {
      await sendTxEmail({
        toEmail: data.user.email,
        kind: opts.kind,
        amount: opts.amount,
        balance: opts.balance,
        reference: opts.reference,
        note: opts.note,
        occurredAt: opts.occurredAt,
      });
    }
    // Await WhatsApp delivery — fire-and-forget gets killed in serverless Workers.
    try {
      const { sendTxWhatsAppForUserId } = await import("@/lib/whatsapp.server");
      await sendTxWhatsAppForUserId({
        userId: opts.userId,
        kind: opts.kind,
        amount: opts.amount,
        balance: opts.balance,
        reference: opts.reference,
        note: opts.note,
        occurredAt: opts.occurredAt,
      });
    } catch (e) {
      console.error("[tx-wa] send failed", e);
    }
    // Mirror to Telegram (best effort)
    try {
      const { notifyUser, tplTx } = await import("@/lib/telegram.server");
      await notifyUser(opts.userId, tplTx({
        kind: opts.kind,
        amount: opts.amount,
        balance: opts.balance,
        reference: opts.reference,
        note: opts.note,
      }));
    } catch (e) {
      console.error("[tx-tg] send failed", e);
    }
  } catch (e) {
    console.error("[tx-email] lookup failed", e);
  }
}
