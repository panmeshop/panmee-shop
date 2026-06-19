// Sends email via Gmail API through the Lovable connector gateway.
// (File name kept for backward compatibility with existing imports.)
// All previous Lovable/Hostinger send paths have been removed; everything
// now goes out from cashmaxsolutions@gmail.com using the Google Mail connector.

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const FROM_EMAIL = "cashmaxsolutions@gmail.com";

function base64url(input: string): string {
  // btoa expects latin1; encode UTF-8 safely first.
  const bytes = new TextEncoder().encode(input);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function buildRfc2822(opts: {
  to: string;
  from: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}): string {
  const boundary = `bnd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
  // RFC 2047 encode subject for non-ASCII safety.
  const encodedSubject = `=?UTF-8?B?${btoa(unescape(encodeURIComponent(opts.subject)))}?=`;
  const headers = [
    `From: ${opts.from}`,
    `To: ${opts.to}`,
    opts.replyTo ? `Reply-To: ${opts.replyTo}` : "",
    `Subject: ${encodedSubject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].filter(Boolean).join("\r\n");

  const body = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    opts.text,
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    opts.html,
    "",
    `--${boundary}--`,
    "",
  ].join("\r\n");

  return `${headers}\r\n\r\n${body}`;
}

export async function sendViaHostinger(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromName?: string;
  replyTo?: string;
}) {
  const lovableKey = process.env.LOVABLE_API_KEY;
  const gmailKey = process.env.GOOGLE_MAIL_API_KEY;
  if (!lovableKey || !gmailKey) {
    throw new Error("Email service not configured");
  }

  const fromName = opts.fromName ?? "Panme Shop";
  const from = `${fromName} <${FROM_EMAIL}>`;

  const raw = base64url(
    buildRfc2822({
      to: opts.to,
      from,
      replyTo: opts.replyTo ?? FROM_EMAIL,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    }),
  );

  const res = await fetch(`${GATEWAY_URL}/users/me/messages/send`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": gmailKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ raw }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Gmail send failed (${res.status}): ${errBody.slice(0, 300)}`);
  }
}
