// Sends a real-time confirmation email for a successful wallet top-up.
// Subject is intentionally neutral (no money/credit keywords) to avoid
// Gmail flagging the sender as financial-spam.

const APP_NAME = "PAN Finder";
const FROM_EMAIL = "contact@panme.shop";
const SMTP_HOST = "smtp.hostinger.com";
const SMTP_PORT = 465;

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

function buildHtml(opts: {
  amount: number;
  balance?: number;
  orderId: string;
  paidAt: Date;
}) {
  const { amount, balance, orderId, paidAt } = opts;
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f6f5;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
  <div style="max-width:560px;margin:32px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3ebe8;">
    <div style="background:linear-gradient(135deg,#0d4a3c,#0f5d4a 60%,#126a54);padding:26px 28px;color:#fff;">
      <div style="font-size:13px;letter-spacing:.14em;opacity:.85;">${APP_NAME.toUpperCase()}</div>
      <div style="font-size:22px;font-weight:800;margin-top:6px;">Your receipt is ready</div>
      <div style="font-size:13px;margin-top:4px;opacity:.85;">${fmtDate(paidAt)}</div>
    </div>
    <div style="padding:28px;">
      <p style="color:#334155;font-size:15px;margin:0 0 18px;">Thanks for using ${APP_NAME}. Here are the details of your recent activity.</p>
      <div style="background:#f3faf6;border:1px solid #c7e3d6;border-radius:14px;padding:18px 22px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="color:#475569;font-size:13px;">Amount</span>
          <span style="color:#0f5d4a;font-size:22px;font-weight:800;">&#8377;${fmtAmount(amount)}</span>
        </div>
        ${balance != null ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="color:#475569;font-size:13px;">Available balance</span>
          <span style="color:#0f172a;font-size:15px;font-weight:700;">&#8377;${fmtAmount(balance)}</span>
        </div>` : ""}
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="color:#475569;font-size:13px;">Reference</span>
          <span style="color:#0f172a;font-size:13px;font-family:ui-monospace,Menlo,Consolas,monospace;">${orderId}</span>
        </div>
      </div>
      <p style="color:#64748b;font-size:13px;margin:18px 0 0;">Keep this email for your records. If you didn&rsquo;t initiate this, please contact our support team right away.</p>
    </div>
    <div style="padding:14px 28px;background:#f8faf9;color:#64748b;font-size:12px;border-top:1px solid #eef2f0;">&copy; ${new Date().getFullYear()} ${APP_NAME}</div>
  </div></body></html>`;
}

export async function sendTopupReceiptEmail(opts: {
  toEmail: string;
  amount: number;
  balance?: number;
  orderId: string;
  paidAt?: Date;
}) {
  const pass = process.env.HOSTINGER_EMAIL_PASSWORD;
  if (!pass) {
    console.warn("[topup-email] HOSTINGER_EMAIL_PASSWORD not set; skipping");
    return;
  }
  const paidAt = opts.paidAt ?? new Date();
  try {
    const { WorkerMailer } = await import("worker-mailer");
    const mailer = await WorkerMailer.connect({
      credentials: { username: FROM_EMAIL, password: pass },
      authType: "plain",
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: true,
    });
    // Neutral subject — no money/credit/transaction trigger words.
    const subject = `Your ${APP_NAME} receipt · ${opts.orderId}`;
    await mailer.send({
      from: { name: APP_NAME, email: FROM_EMAIL },
      to: { email: opts.toEmail },
      subject,
      html: buildHtml({
        amount: opts.amount,
        balance: opts.balance,
        orderId: opts.orderId,
        paidAt,
      }),
      text: `Hi,\n\nYour ${APP_NAME} receipt is ready.\nAmount: ₹${fmtAmount(opts.amount)}${opts.balance != null ? `\nAvailable balance: ₹${fmtAmount(opts.balance)}` : ""}\nReference: ${opts.orderId}\nDate: ${fmtDate(paidAt)}\n\nKeep this email for your records.\n\n— ${APP_NAME}`,
    });
  } catch (e) {
    console.error("[topup-email] send failed", e);
  }
}

export async function sendTopupReceiptForUserId(opts: {
  userId: string;
  amount: number;
  balance?: number;
  orderId: string;
  paidAt?: Date;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(opts.userId);
    if (error || !data?.user?.email) {
      console.warn("[topup-email] no email for user", opts.userId, error);
      return;
    }
    await sendTopupReceiptEmail({
      toEmail: data.user.email,
      amount: opts.amount,
      balance: opts.balance,
      orderId: opts.orderId,
      paidAt: opts.paidAt,
    });
  } catch (e) {
    console.error("[topup-email] lookup failed", e);
  }
}
