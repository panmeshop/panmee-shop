import { sendLovableEmail } from "@lovable.dev/email-js";

const SENDER_DOMAIN = "notify.panme.shop";
const FROM_EMAIL = `noreply@${SENDER_DOMAIN}`;

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function getOrCreateUnsubscribeToken(email: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const normalized = email.toLowerCase();
  const db = supabaseAdmin as any;

  const { data: existing } = await db
    .from("email_unsubscribe_tokens")
    .select("token, used_at")
    .eq("email", normalized)
    .maybeSingle();

  if (existing && !existing.used_at) return existing.token as string;

  const token = generateToken();
  const { error } = await db
    .from("email_unsubscribe_tokens")
    .upsert({ token, email: normalized }, { onConflict: "email", ignoreDuplicates: true });
  if (error) throw new Error(`Failed to create unsubscribe token: ${error.message}`);

  const { data: stored, error: reErr } = await db
    .from("email_unsubscribe_tokens")
    .select("token")
    .eq("email", normalized)
    .maybeSingle();
  if (reErr || !stored) throw new Error("Failed to read back unsubscribe token");
  return stored.token as string;
}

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
  const idempotencyKey = `app-${opts.to.toLowerCase()}-${opts.subject}-${Date.now()}`;
  const unsubscribeToken = await getOrCreateUnsubscribeToken(opts.to);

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
      unsubscribe_token: unsubscribeToken,
      reply_to: opts.replyTo ?? FROM_EMAIL,
    },
    { apiKey },
  );
}
