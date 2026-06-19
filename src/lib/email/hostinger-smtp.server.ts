import { WorkerMailer } from "worker-mailer";

export async function sendViaHostinger(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  fromName?: string;
  replyTo?: string;
}) {
  const host = process.env.SMTP_HOST;
  const portStr = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  if (!host || !portStr || !user || !pass) {
    throw new Error("SMTP not configured");
  }
  const port = Number(portStr);
  const fromName = opts.fromName ?? "PanMe Shop";

  const mailer = await WorkerMailer.connect({
    host,
    port,
    secure: port === 465,
    startTls: port === 587,
    credentials: { username: user, password: pass },
    authType: ["plain", "login"],
  });

  try {
    await mailer.send({
      from: { name: fromName, email: user },
      to: opts.to,
      replyTo: opts.replyTo ?? user,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });
  } finally {
    try {
      await mailer.close();
    } catch {
      // ignore
    }
  }
}
