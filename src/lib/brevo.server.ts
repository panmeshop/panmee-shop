// Server-only Brevo email sender via Lovable connector gateway.
// Do not import from client code.

const GATEWAY_URL = "https://connector-gateway.lovable.dev/brevo";
const APP_NAME = "PAN Finder";
const FROM_EMAIL = "shop.panme@gmail.com";

export type BrevoEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendBrevoEmail({ to, subject, html, text }: BrevoEmailInput) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const brevoKey = process.env.BREVO_API_KEY;
  if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");
  if (!brevoKey) throw new Error("BREVO_API_KEY is not configured");

  const res = await fetch(`${GATEWAY_URL}/smtp/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": brevoKey,
    },
    body: JSON.stringify({
      sender: { name: APP_NAME, email: FROM_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo send failed: ${res.status} ${body.slice(0, 300)}`);
  }
  return res.json().catch(() => ({}));
}

const BRAND = "#0f5d4a";

function shell(title: string, inner: string) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f3f6f5;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;">
  <div style="max-width:520px;margin:32px auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e3ebe8;">
    <div style="background:linear-gradient(135deg,#0d4a3c,${BRAND} 60%,#126a54);padding:22px 28px;color:#fff;">
      <div style="font-size:13px;letter-spacing:.14em;opacity:.85;">${APP_NAME.toUpperCase()}</div>
      <div style="font-size:20px;font-weight:800;margin-top:4px;">${title}</div>
    </div>
    <div style="padding:28px;">${inner}</div>
    <div style="padding:14px 28px;background:#f8faf9;color:#64748b;font-size:12px;border-top:1px solid #eef2f0;">© ${new Date().getFullYear()} ${APP_NAME}</div>
  </div></body></html>`;
}

export function otpEmailHtml(code: string, purpose: "login" | "reset") {
  const title = purpose === "login" ? "Your login verification code" : "Your password reset code";
  const sub = purpose === "login"
    ? "Use the code below to sign in."
    : "Use the code below to reset your password.";
  const inner = `
    <p style="color:#334155;font-size:15px;margin:0 0 14px;">${sub}</p>
    <div style="text-align:center;margin:22px 0 18px;">
      <div style="display:inline-block;letter-spacing:14px;font-size:34px;font-weight:800;color:${BRAND};background:#e8f4ef;border:1px solid #c7e3d6;border-radius:12px;padding:16px 22px;">${code}</div>
    </div>
    <p style="color:#475569;font-size:13px;margin:0;">This code is valid for <b>10 minutes</b>. If you didn't request it, you can ignore this email.</p>`;
  return shell(title, inner);
}

export function paymentSuccessHtml(opts: {
  amount: number;
  balance: number;
  txnRef: string;
  paidAt: Date;
}) {
  const fmt = (n: number) => `₹${n.toFixed(2)}`;
  const dt = opts.paidAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const inner = `
    <p style="color:#334155;font-size:15px;margin:0 0 16px;">Your wallet top-up was successful.</p>
    <div style="text-align:center;margin:18px 0 22px;">
      <div style="font-size:13px;color:#64748b;margin-bottom:6px;">Amount credited</div>
      <div style="display:inline-block;font-size:32px;font-weight:800;color:${BRAND};background:#e8f4ef;border:1px solid #c7e3d6;border-radius:12px;padding:14px 26px;">${fmt(opts.amount)}</div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:14px;color:#334155;">
      <tr><td style="padding:8px 0;color:#64748b;">New balance</td><td style="padding:8px 0;text-align:right;font-weight:600;">${fmt(opts.balance)}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #eef2f0;">Transaction ID</td><td style="padding:8px 0;text-align:right;border-top:1px solid #eef2f0;font-family:ui-monospace,monospace;font-size:12px;">${opts.txnRef}</td></tr>
      <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #eef2f0;">Date</td><td style="padding:8px 0;text-align:right;border-top:1px solid #eef2f0;">${dt}</td></tr>
    </table>`;
  return shell("Payment received", inner);
}
