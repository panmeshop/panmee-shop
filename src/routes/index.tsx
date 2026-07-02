import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Eye, EyeOff, ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { sendOtp, verifyOtp, resetPassword, verifyCaptcha } from "@/lib/otp.functions";
import { swalSuccess, swalError } from "@/lib/swal";
import panLogo from "@/assets/pan-logo.asset.json";
import heroImage from "@/assets/find-pan-hero.asset.json";

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY ?? ""; 

function useTurnstile() {
  const [token, setToken] = useState<string>("");
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  const reset = useCallback(() => {
    setToken("");
    if (widgetIdRef.current && (window as any).turnstile) {
      (window as any).turnstile.reset(widgetIdRef.current);
    }
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    const win = window as any;
    const render = () => {
      if (!widgetRef.current || !win.turnstile) return;
      if (widgetIdRef.current) win.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = win.turnstile.render(widgetRef.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (t: string) => setToken(t),
        "error-callback": () => setToken(""),
        "expired-callback": () => setToken(""),
        theme: "light",
        size: "normal",
      });
    };
    if (!win.turnstile) {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = render;
      document.body.appendChild(script);
    } else {
      render();
    }
    return () => {
      if (widgetIdRef.current && win.turnstile) {
        win.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, []);

  return { token, reset, widgetRef };
}

const TYPING_PHRASES = [
  "Lost your PAN card? Find it instantly.",
  "Misplaced PAN? Recover it in seconds.",
  "Forgot your PAN number? We'll find it.",
  "Lost PAN, found fast — just enter Aadhaar.",
];

function useTypewriter(phrases: string[], typeMs = 55, eraseMs = 28, holdMs = 1400) {
  const [text, setText] = useState("");
  const [idx, setIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const full = phrases[idx % phrases.length];
    if (!deleting && text === full) {
      const t = setTimeout(() => setDeleting(true), holdMs);
      return () => clearTimeout(t);
    }
    if (deleting && text === "") {
      setDeleting(false);
      setIdx((i) => (i + 1) % phrases.length);
      return;
    }
    const t = setTimeout(() => {
      setText((cur) => deleting ? cur.slice(0, -1) : full.slice(0, cur.length + 1));
    }, deleting ? eraseMs : typeMs);
    return () => clearTimeout(t);
  }, [text, deleting, idx, phrases, typeMs, eraseMs, holdMs]);

  return text;
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Instant Aadhar to Pan Finder" },
      { name: "description", content: "Find & verify PAN and Aadhaar details instantly." },
    ],
  }),
  component: AuthPage,
});

const BRAND = "#0f5d4a";

function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const masked = local.length <= 2 ? local : local[0] + "*".repeat(local.length - 2) + local[local.length - 1];
  return `${masked}@${domain}`;
}

type Mode = "login" | "register" | "forgot";


function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("register");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" }).catch(() => {});
    });
  }, [navigate]);

  const goDash = () => navigate({ to: "/dashboard" }).catch(() => {});

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-white">
      {/* LEFT PANEL — compact */}
      <div
        className="hidden md:flex md:w-[55%] h-full flex-col px-10 py-8 text-white"
        style={{ background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 60%, #126a54 100%)` }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden ring-2 ring-white/30">
            <img src={panLogo.url} alt="PANME.SHOP" className="w-full h-full object-cover" />
          </div>
          <span className="text-xl font-bold">PAN Finder</span>
        </div>

        <HeroPanel />

        <div className="mt-4 flex justify-center">
          <WhatsAppContact />
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 h-full flex items-center justify-center px-4 sm:px-6 md:px-14 py-6 overflow-y-auto">
        <div className={mode === "register" ? "w-full max-w-md md:translate-x-8" : "w-full max-w-md"}>
          {mode === "register" && <RegisterForm onSwitch={() => setMode("login")} />}
          {mode === "login" && (
            <LoginForm
              onSwitch={() => setMode("register")}
              onForgot={() => setMode("forgot")}
              onSuccess={goDash}
            />
          )}
          {mode === "forgot" && <ForgotForm onBack={() => setMode("login")} onSuccess={goDash} />}
        </div>
      </div>
    </div>
  );
}

function HeroPanel() {
  const typed = useTypewriter(TYPING_PHRASES);
  return (
    <>
      <div className="mt-4 min-h-[68px]">
        <h1
          className="text-3xl md:text-[34px] leading-snug text-white"
          style={{ fontFamily: "'Caveat', cursive", fontWeight: 700 }}
        >
          {typed}
          <span className="inline-block w-[2px] h-7 align-[-4px] ml-1 bg-white/90 animate-pulse" />
        </h1>
        <p className="mt-2 text-white/85 text-sm">Trace the truth.</p>
      </div>

      <div className="mt-2 flex-1 flex items-start justify-center min-h-0">
        <img
          src={heroImage.url}
          alt="Find lost PAN card illustration"
          draggable={false}
          className="max-h-[420px] w-auto object-contain rounded-2xl drop-shadow-2xl select-none animate-in fade-in zoom-in-95 duration-700"
        />
      </div>
    </>
  );
}

function WhatsAppContact() {
  return (
    <a
      href="https://wa.me/919394723921"
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-3 rounded-full bg-white/10 backdrop-blur-sm px-5 py-3 border border-white/20 shadow-lg transition-all duration-300 hover:bg-white/20 hover:scale-105 hover:shadow-2xl animate-in fade-in zoom-in-95 duration-700"
      aria-label="Chat on WhatsApp +919394723921"
    >
      <span className="relative flex items-center justify-center w-10 h-10 rounded-full bg-[#25D366] text-white shadow-md shrink-0">
        <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.521.074-.797.372-.275.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
        <span className="absolute inset-0 rounded-full bg-[#25D366] animate-ping opacity-40" />
      </span>
      <span className="text-2xl font-extrabold tracking-tight">+91 93947 23921</span>
    </a>
  );
}

const inputCls =
  "w-full h-11 px-3 rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20 transition";
const compactInputCls =
  "w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20 transition text-sm";

function Field({ label, children, right, compact }: { label: string; children: React.ReactNode; right?: React.ReactNode; compact?: boolean }) {
  return (
    <div className={compact ? "mb-3" : "mb-4"}>
      <div className="flex justify-between items-center mb-1.5">
        <label className={compact ? "text-xs font-semibold text-slate-800" : "text-sm font-medium text-slate-800"}>{label}</label>
        {right}
      </div>
      {children}
    </div>
  );
}

function PrimaryBtn({ children, compact, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { compact?: boolean }) {
  return (
    <button
      {...p}
      className={
        `w-full ${compact ? "h-11 text-sm" : "h-12"} rounded-md font-bold tracking-wide text-white disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed ` +
        (p.className ?? "")
      }
      style={{ backgroundColor: BRAND, ...(p.style ?? {}) }}
    >
      {children}
    </button>
  );
}

/* ---------------- REGISTER ---------------- */
function RegisterForm({ onSwitch }: { onSwitch: () => void }) {
  const verifyCaptchaFn = useServerFn(verifyCaptcha);
  const { token: turnstileToken, reset: resetTurnstile, widgetRef } = useTurnstile();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [agree, setAgree] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setOk(null);
    if (!agree) return setError("Please accept T&C and Privacy Policy.");
    if (!/^\d{10}$/.test(mobile)) return setError("Enter a valid 10-digit whatsapp number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (TURNSTILE_SITE_KEY && !turnstileToken) return setError("Please complete the security check.");

    setLoading(true);
    try {
      if (TURNSTILE_SITE_KEY) {
        await verifyCaptchaFn({ data: { turnstileToken } });
      }
    } catch (err: any) {
      setLoading(false);
      resetTurnstile();
      return setError(err?.message || "Security check failed.");
    }
    const metaData: Record<string, any> = { full_name: name, mobile };
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: metaData, emailRedirectTo: `${window.location.origin}/` },
    });
    // Always sign out — never auto-login after registration
    await supabase.auth.signOut().catch(() => {});
    setLoading(false);
    if (error) { resetTurnstile(); swalError(error.message); return setError(error.message); }
    setName(""); setMobile(""); setPassword("");
    resetTurnstile();
    await swalSuccess("Account created successfully! Please login to continue.");
    onSwitch();
  };

  return (
    <form onSubmit={submit} style={{ ["--brand" as any]: BRAND }}>
      <h2 className="text-xl font-extrabold text-slate-900 mb-4">Register new account</h2>

      <Field label="Name" compact>
        <input className={compactInputCls} placeholder="Enter Your Name" value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="WhatsApp No." compact>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-700 font-medium pointer-events-none select-none">+91</span>
          <input className={compactInputCls + " pl-12"} inputMode="numeric" maxLength={10}
            placeholder="10-digit whatsapp number" value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
            pattern="\d{10}" required />
        </div>
      </Field>
      <Field label="Email" compact>
        <input type="email" className={compactInputCls} placeholder="Enter Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password" compact>
        <div className="relative">
          <input type={showPw ? "text" : "password"} className={compactInputCls + " pr-10"}
            placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer">
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </Field>


      <label className="flex items-center gap-2 text-xs text-slate-800 mb-3 select-none cursor-pointer">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="w-4 h-4 accent-[var(--brand)] cursor-pointer" />
        <span>
          I agree to the following: <a className="font-semibold cursor-pointer" style={{ color: BRAND }} href="#">T&amp;C</a> and{" "}
          <a className="font-semibold cursor-pointer" style={{ color: BRAND }} href="#">Privacy Policy</a>
        </span>
      </label>

      {TURNSTILE_SITE_KEY && (
        <div className="mb-3 flex justify-center">
          <div ref={widgetRef} />
        </div>
      )}

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
      {ok && <div className="text-sm text-green-700 mb-3">{ok}</div>}

      <PrimaryBtn type="submit" disabled={loading || (TURNSTILE_SITE_KEY ? !turnstileToken : false)} compact>{loading ? "PLEASE WAIT…" : "REGISTER"}</PrimaryBtn>

      <div className="text-center text-sm mt-4 text-slate-700">
        Have an account?{" "}
        <button type="button" onClick={onSwitch} className="font-bold underline cursor-pointer" style={{ color: BRAND }}>Login</button>
      </div>
    </form>
  );
}

/* ---------------- LOGIN with OTP + Turnstile ---------------- */
function LoginForm({ onSwitch, onForgot, onSuccess }: { onSwitch: () => void; onForgot: () => void; onSuccess: () => void }) {
  const sendOtpFn = useServerFn(sendOtp);
  const verifyOtpFn = useServerFn(verifyOtp);
  const { token: turnstileToken, reset: resetTurnstile, widgetRef } = useTurnstile();

  const [step, setStep] = useState<"creds" | "otp">("creds");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [keep, setKeep] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // OTP step state
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpVerified, setOtpVerified] = useState(false);
  const [resending, setResending] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const sendOtpStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Enter a valid password.");
    if (TURNSTILE_SITE_KEY && !turnstileToken) return setError("Please complete the security check.");
    setLoading(true);
    const { error: sErr } = await supabase.auth.signInWithPassword({ email, password });
    if (sErr) { setLoading(false); return setError(sErr.message); }
    await supabase.auth.signOut();
    try {
      await sendOtpFn({ data: { email, purpose: "login", turnstileToken: turnstileToken || undefined } });
      setStep("otp");
      setOtp(["", "", "", "", "", ""]);
      setOtpVerified(false);
      setInfo(`We sent a 6-digit code to ${maskEmail(email)}`);
    } catch (err: any) {
      setError(err?.message || "Failed to send code");
    } finally { setLoading(false); }
  };

  const verifyAndLogin = async () => {
    setError(null);
    const code = otp.join("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code.");
    setLoading(true);
    try {
      await verifyOtpFn({ data: { email, code, purpose: "login" } });
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!keep) window.addEventListener("beforeunload", () => supabase.auth.signOut(), { once: true });
      setOtpVerified(true);
      await swalSuccess("Login successful! Welcome back.");
      onSuccess();
    } catch (err: any) {
      setError(err?.message || "Invalid code");
      swalError(err?.message || "Invalid code");
    } finally { setLoading(false); }
  };

  const resend = async () => {
    setError(null); setInfo(null); setResending(true);
    try {
      await sendOtpFn({ data: { email, purpose: "login", turnstileToken: turnstileToken || undefined, resend: true } });
      setOtp(["", "", "", "", "", ""]);
      setOtpVerified(false);
      setInfo(`A new code was sent to ${maskEmail(email)}. The previous code no longer works.`);
    } catch (err: any) {
      setError(err?.message || "Failed to resend");
    } finally { setResending(false); }
  };

  return (
    <div style={{ ["--brand" as any]: BRAND }}>
      <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Sign in to Account</h2>

      {step === "creds" && (
        <form onSubmit={sendOtpStep}>
          <Field label="Email">
            <input type="email" className={inputCls} placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="Password" right={
            <button type="button" onClick={onForgot} className="text-sm font-semibold cursor-pointer" style={{ color: BRAND }}>
              Forgot Password ?
            </button>
          }>
            <div className="relative">
              <input type={showPw ? "text" : "password"} className={inputCls + " pr-10"}
                placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </Field>

          {TURNSTILE_SITE_KEY && (
            <div className="mb-3 flex justify-center">
              <div ref={widgetRef} />
            </div>
          )}

          {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

          <PrimaryBtn type="submit" disabled={loading || (TURNSTILE_SITE_KEY ? !turnstileToken : false)}>{loading ? "SENDING OTP…" : "SEND OTP"}</PrimaryBtn>

          <div className="text-center text-sm mt-5 text-slate-700">New to PAN Finder?</div>
          <button type="button" onClick={onSwitch} className="mt-3 w-full h-12 rounded-md font-bold tracking-wide cursor-pointer"
            style={{ backgroundColor: "#d6ece4", color: BRAND }}>
            CREATE NEW ACCOUNT
          </button>
        </form>
      )}

      {step === "otp" && (
        <div>
          <button type="button" onClick={() => { setStep("creds"); setError(null); setInfo(null); resetTurnstile(); }}
            className="flex items-center gap-1.5 text-sm font-semibold mb-4 cursor-pointer" style={{ color: BRAND }}>
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <p className="text-sm text-slate-700 mb-4">{info ?? `Enter the 6-digit code sent to ${maskEmail(email)}`}</p>

          <OtpBoxes value={otp} onChange={setOtp} disabled={otpVerified} />

          {error && <div className="text-sm text-red-600 mt-3">{error}</div>}

          <div className="mt-5 space-y-3">
            <PrimaryBtn type="button" onClick={verifyAndLogin} disabled={loading || otp.join("").length !== 6}>
              {loading ? "LOGGING IN…" : "VERIFY & LOGIN"}
            </PrimaryBtn>

            <button type="button" onClick={resend} disabled={resending}
              className="w-full h-11 rounded-md font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ backgroundColor: "#d6ece4", color: BRAND }}>
              {resending ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : "Resend OTP"}
            </button>

            <p className="text-[11px] text-center text-slate-400 leading-relaxed">
              Can't find the email? Check your <span className="bg-yellow-200 text-yellow-900 font-semibold px-1 rounded">Spam or Promotions folder</span>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- FORGOT PASSWORD ---------------- */
function ForgotForm({ onBack, onSuccess }: { onBack: () => void; onSuccess: () => void }) {
  const sendOtpFn = useServerFn(sendOtp);
  const verifyOtpFn = useServerFn(verifyOtp);
  const resetFn = useServerFn(resetPassword);
  const { token: turnstileToken, reset: resetTurnstile, widgetRef } = useTurnstile();

  const [step, setStep] = useState<"email" | "otp" | "newpw">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [checking, setChecking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const sendEmailStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setInfo(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (TURNSTILE_SITE_KEY && !turnstileToken) return setError("Please complete the security check.");
    setChecking(true);
    try {
      await sendOtpFn({ data: { email, purpose: "reset", turnstileToken: turnstileToken || undefined } });
      setStep("otp");
      setInfo("We sent a 6-digit code to " + maskEmail(email));
    } catch (err: any) {
      setError(err?.message || "Could not send code");
    } finally { setChecking(false); }
  };

  const verifyStep = async () => {
    setError(null);
    const code = otp.join("");
    if (!/^\d{6}$/.test(code)) return setError("Enter the 6-digit code.");
    setLoading(true);
    try {
      await verifyOtpFn({ data: { email, code, purpose: "reset" } });
      setStep("newpw");
    } catch (err: any) {
      setError(err?.message || "Invalid code");
    } finally { setLoading(false); }
  };

  const resend = async () => {
    setError(null); setInfo(null); setChecking(true);
    try {
      await sendOtpFn({ data: { email, purpose: "reset", turnstileToken: turnstileToken || undefined, resend: true } });
      setOtp(["", "", "", "", "", ""]);
      setInfo("A new code was sent. The previous code no longer works.");
    } catch (err: any) {
      setError(err?.message || "Failed to resend");
    } finally { setChecking(false); }
  };

  const doReset = async () => {
    setError(null);
    if (pw1.length < 6) return setError("Password must be at least 6 characters.");
    if (pw1 !== pw2) return setError("Passwords do not match.");
    setLoading(true);
    try {
      await resetFn({ data: { email, code: otp.join(""), newPassword: pw1 } });
      // Auto sign-in
      const { error: sErr } = await supabase.auth.signInWithPassword({ email, password: pw1 });
      if (sErr) throw sErr;
      onSuccess();
    } catch (err: any) {
      setError(err?.message || "Reset failed");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ ["--brand" as any]: BRAND }}>
      <button type="button" onClick={onBack}
        className="flex items-center gap-1.5 text-sm font-semibold mb-4 cursor-pointer" style={{ color: BRAND }}>
        <ArrowLeft className="w-4 h-4" /> Back to login
      </button>
      <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Reset password</h2>

      {step === "email" && (
        <form onSubmit={sendEmailStep}>
          <Field label="Email">
            <input type="email" className={inputCls} placeholder="Enter your registered email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>

          {TURNSTILE_SITE_KEY && (
            <div className="mb-3 flex justify-center">
              <div ref={widgetRef} />
            </div>
          )}

          {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

          <PrimaryBtn type="submit" disabled={checking || (TURNSTILE_SITE_KEY ? !turnstileToken : false)}>
            {checking ? (
              <span className="flex items-center justify-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> SENDING…</span>
            ) : "SEND OTP"}
          </PrimaryBtn>
        </form>
      )}

      {step === "otp" && (
        <div>
          <p className="text-sm text-slate-700 mb-4">{info ?? `Enter the 6-digit code sent to ${maskEmail(email)}`}</p>
          <OtpBoxes value={otp} onChange={setOtp} />

          {error && <div className="text-sm text-red-600 mt-3">{error}</div>}

          <div className="mt-5 space-y-3">
            <PrimaryBtn type="button" onClick={verifyStep} disabled={loading || otp.join("").length !== 6}>
              {loading ? "VERIFYING…" : "VERIFY"}
            </PrimaryBtn>
            <button type="button" onClick={resend} disabled={checking}
              className="w-full h-11 rounded-md font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ backgroundColor: "#d6ece4", color: BRAND }}>
              {checking ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : "Resend OTP"}
            </button>

            <p className="text-[11px] text-center text-slate-400 leading-relaxed">
              Can't find the email? Check your <span className="bg-yellow-200 text-yellow-900 font-semibold px-1 rounded">Spam or Promotions folder</span>.
            </p>
          </div>
        </div>
      )}

      {step === "newpw" && (
        <div>
          <Field label="New password">
            <div className="relative">
              <input type={showPw ? "text" : "password"} className={inputCls + " pr-10"}
                placeholder="Enter new password" value={pw1} onChange={(e) => setPw1(e.target.value)} required />
              <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 cursor-pointer">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </Field>
          <Field label="Confirm password">
            <input type={showPw ? "text" : "password"} className={inputCls}
              placeholder="Re-enter new password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          </Field>

          {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

          <PrimaryBtn type="button" onClick={doReset} disabled={loading}>
            {loading ? "UPDATING…" : "RESET & LOGIN"}
          </PrimaryBtn>
        </div>
      )}
    </div>
  );
}

/* ---------------- OTP boxes ---------------- */
function OtpBoxes({ value, onChange, disabled }: { value: string[]; onChange: (v: string[]) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const setAt = (i: number, ch: string) => {
    const next = [...value];
    next[i] = ch;
    onChange(next);
  };

  return (
    <div className="flex items-center justify-between gap-1.5 sm:gap-2" style={{ ["--brand" as any]: BRAND }}>
      {value.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          disabled={disabled}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(-1);
            setAt(i, v);
            if (v && i < 5) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
            if (!text) return;
            e.preventDefault();
            const next = ["", "", "", "", "", ""];
            for (let k = 0; k < text.length; k++) next[k] = text[k];
            onChange(next);
            refs.current[Math.min(text.length, 5)]?.focus();
          }}
          className="w-[14%] min-w-0 aspect-[3/4] max-h-14 text-center text-xl sm:text-2xl font-bold rounded-lg border-2 border-slate-300 bg-white text-slate-900 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20 transition disabled:opacity-60"
        />
      ))}
    </div>
  );
}
