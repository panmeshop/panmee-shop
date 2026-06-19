import { sendLovableEmail } from "@lovable.dev/email-js";

const SENDER_DOMAIN = "notify.panme.shop";
const FROM_EMAIL = `noreply@${SENDER_DOMAIN}`;

export async function sendViaHostinger(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromName?: string;
  replyTo?: string;
}) {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("Email service not configured");

  const fromName = opts.fromName ?? "PanMe Shop";
  const idempotencyKey = `otp-${opts.to.toLowerCase()}-${opts.subject}-${Date.now()}`;

  await sendLovableEmail(
    {
      to: opts.to,
      from: `${fromName} <${FROM_EMAIL}>`,
      sender_domain: SENDER_DOMAIN,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
      purpose: "transactional",
      label: "otp-verification",
      idempotency_key: idempotencyKey,
      reply_to: opts.replyTo ?? FROM_EMAIL,
    },
    { apiKey },
  );
}
