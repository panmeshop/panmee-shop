import { createServerFn } from "@tanstack/react-start";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const APP_NAME = "PAN Finder";
const FROM_EMAIL = "shop.panme@gmail.com";

async function sha256(s: string) {
  const data = new TextEncoder().encode(s);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function genCode() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] % 1_000_000).toString().padStart(6, "0");
}

async function verifyTurnstile(token?: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return { ok: true }; // not configured = skip
  if (!token) throw new Error("Security check failed. Please try again.");
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token }),
  });
  const data = await res.json();
  if (!data.success) throw new Error("Security check failed. Please try again.");
  return { ok: true };
}


export const sendOtp = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; purpose: "login" | "reset"; turnstileToken?: string; resend?: boolean }) => {
    if (!d || typeof d.email !== "string" || !EMAIL_RE.test(d.email)) throw new Error("Invalid email");
    if (d.purpose !== "login" && d.purpose !== "reset") throw new Error("Invalid purpose");
    return { email: d.email.toLowerCase().trim(), purpose: d.purpose, turnstileToken: d.turnstileToken, resend: !!d.resend };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // On resend, skip Turnstile if a recent (≤5 min) OTP exists for this email+purpose
    // — proves the user already passed the captcha for this session.
    let skipCaptcha = false;
    if (data.resend) {
      const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: recent } = await supabaseAdmin
        .from("otp_codes")
        .select("id")
        .eq("email", data.email)
        .eq("purpose", data.purpose)
        .gte("created_at", since)
        .limit(1)
        .maybeSingle();
      if (recent) skipCaptcha = true;
    }
    if (!skipCaptcha) await verifyTurnstile(data.turnstileToken);

    if (data.purpose === "reset") {
      const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      if (error) throw new Error("Unable to verify email");
      const exists = list.users.some((u) => (u.email ?? "").toLowerCase() === data.email);
      if (!exists) throw new Error("No account found with this email.");
    }

    const code = genCode();
    const code_hash = await sha256(code);
    const expires_at = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await supabaseAdmin
      .from("otp_codes")
      .update({ consumed: true })
      .eq("email", data.email)
      .eq("purpose", data.purpose)
      .eq("consumed", false);

    const { error: insErr } = await supabaseAdmin
      .from("otp_codes")
      .insert({ email: data.email, code_hash, purpose: data.purpose, expires_at });
    if (insErr) throw new Error("Failed to issue code");

    const pass = process.env.GMAIL_APP_PASSWORD;
    if (!pass) throw new Error("Email service not configured");

    const { sendBrevoEmail: _unused, otpEmailHtml } = await import("@/lib/brevo.server");
    void _unused;

    const { WorkerMailer } = await import("worker-mailer");
    const mailer = await WorkerMailer.connect({
      credentials: { username: FROM_EMAIL, password: pass },
      authType: "plain",
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
    });
    const subject = data.purpose === "login"
      ? `Verify your sign-in to ${APP_NAME}`
      : `Reset your ${APP_NAME} password`;
    await mailer.send({
      from: { name: APP_NAME, email: FROM_EMAIL },
      to: { email: data.email },
      subject,
      html: otpEmailHtml(code, data.purpose),
      text: `Your ${APP_NAME} ${data.purpose === "login" ? "login" : "password reset"} verification code is ${code}. This code is valid for 10 minutes.`,
    });

    return { ok: true };
  });

export const verifyOtp = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; code: string; purpose: "login" | "reset" }) => {
    if (!d || !EMAIL_RE.test(d.email)) throw new Error("Invalid email");
    if (!/^\d{6}$/.test(d.code)) throw new Error("Enter the 6-digit code");
    if (d.purpose !== "login" && d.purpose !== "reset") throw new Error("Invalid purpose");
    return { email: d.email.toLowerCase().trim(), code: d.code, purpose: d.purpose };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const code_hash = await sha256(data.code);
    const { data: row, error } = await supabaseAdmin
      .from("otp_codes")
      .select("id, expires_at, consumed")
      .eq("email", data.email)
      .eq("purpose", data.purpose)
      .eq("code_hash", code_hash)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !row) throw new Error("Invalid code");
    if (row.consumed) throw new Error("This code has already been used");
    if (new Date(row.expires_at).getTime() < Date.now()) throw new Error("This code has expired");
    return { ok: true };
  });

export const verifyCaptcha = createServerFn({ method: "POST" })
  .inputValidator((d: { turnstileToken?: string }) => ({ turnstileToken: d?.turnstileToken }))
  .handler(async ({ data }) => {
    await verifyTurnstile(data.turnstileToken);
    return { ok: true };
  });

export const resetPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { email: string; code: string; newPassword: string }) => {
    if (!d || !EMAIL_RE.test(d.email)) throw new Error("Invalid email");
    if (!/^\d{6}$/.test(d.code)) throw new Error("Enter the 6-digit code");
    if (typeof d.newPassword !== "string" || d.newPassword.length < 6)
      throw new Error("Password must be at least 6 characters");
    return { email: d.email.toLowerCase().trim(), code: d.code, newPassword: d.newPassword };
  })
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const code_hash = await sha256(data.code);
    const { data: row, error } = await supabaseAdmin
      .from("otp_codes")
      .select("id, expires_at, consumed")
      .eq("email", data.email)
      .eq("purpose", "reset")
      .eq("code_hash", code_hash)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !row) throw new Error("Invalid code");
    if (row.consumed) throw new Error("This code has already been used");
    if (new Date(row.expires_at).getTime() < Date.now()) throw new Error("This code has expired");

    const { data: list, error: listErr } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listErr) throw new Error("Unable to update password");
    const user = list.users.find((u) => (u.email ?? "").toLowerCase() === data.email);
    if (!user) throw new Error("Account not found");

    const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(user.id, { password: data.newPassword });
    if (updErr) throw new Error(updErr.message);

    await supabaseAdmin.from("otp_codes").update({ consumed: true }).eq("id", row.id);
    return { ok: true };
  });
