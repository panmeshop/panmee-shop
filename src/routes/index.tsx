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
  "Welcome to PANME — simple & secure.",
  "Fast digital services, zero paperwork.",
  "Trusted by CSC & cyber cafe operators.",
  "One dashboard for all your requests.",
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

const HOME_TITLE = "Aadhaar to PAN Finder | Lost PAN Card Recover Online | Panme Shop";
const HOME_DESC =
  "Free Aadhaar to PAN finder — instantly find your lost PAN card number using Aadhaar. NSDL-backed PAN search, e-PAN download & online CSC / cyber cafe services at Panme Shop.";
const HOME_URL = "https://panme.shop/";
const HOME_OG = "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0e56e629-5d62-460b-a507-ccc159e764ce/id-preview-51c66429--8d64e235-3585-4cc6-9351-c0da356183ff.lovable.app-1781417888882.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: HOME_TITLE },
      { name: "description", content: HOME_DESC },
      {
        name: "keywords",
        content:
          "pan finder, lost pan find, aadhar to pan finder, aadhaar to pan, mera aadhar kho gaya, free aadhar to pan finder, nsdl pan finder, pan card search by aadhaar, pan number search, forgot pan number, e-pan download, online pan services, csc services, cyber cafe services",
      },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: HOME_TITLE },
      { property: "og:description", content: HOME_DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: HOME_URL },
      { property: "og:image", content: HOME_OG },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: HOME_TITLE },
      { name: "twitter:description", content: HOME_DESC },
      { name: "twitter:image", content: HOME_OG },
    ],
    links: [{ rel: "canonical", href: HOME_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Panme Shop",
          url: "https://panme.shop",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://panme.shop/services?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Panme Shop",
          url: "https://panme.shop",
          logo: "https://panme.shop/favicon.ico",
          sameAs: ["https://panme.shop/trust"],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Aadhaar to PAN Finder",
          name: "Instant Aadhaar to PAN Finder",
          provider: { "@type": "Organization", name: "Panme Shop", url: "https://panme.shop" },
          areaServed: { "@type": "Country", name: "India" },
          description: HOME_DESC,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Mera aadhar kho gaya, PAN kaise nikale?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Panme Shop ke PAN Finder par apna 12-digit Aadhaar number daaliye. Aapka linked PAN number turant screen par mil jayega.",
              },
            },
            {
              "@type": "Question",
              name: "Lost PAN card kaise recover kare Aadhaar se?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Panme Shop uses NSDL/Protean partner APIs to fetch your PAN number from your Aadhaar in seconds — no paperwork, no visit to any office.",
              },
            },
            {
              "@type": "Question",
              name: "Is Aadhaar to PAN finder free?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "New users ko free trial milta hai. Uske baad har search par sirf ek small wallet charge lagta hai. Agar PAN nahi milta to amount instantly refund ho jata hai.",
              },
            },
            {
              "@type": "Question",
              name: "Is this an official NSDL PAN finder?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Panme Shop queries official PAN records through authorized NSDL / Protean partner APIs, so results come live from official sources.",
              },
            },
            {
              "@type": "Question",
              name: "PAN number bhool gaya, kaise pata karu?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Agar aap apna PAN number bhool gaye ho, to Panme Shop PAN Finder me sirf Aadhaar number daaliye — instant PAN result milega.",
              },
            },
            {
              "@type": "Question",
              name: "Can I download e-PAN from Panme Shop?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Haan — PAN mil jane ke baad aap direct e-PAN download link se apna official e-PAN PDF download kar sakte ho.",
              },
            },
          ],
        }),
      },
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
          <span className="text-xl font-bold">PANME</span>
        </div>

        <HeroPanel />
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
        {/* Hero image frame — recommended upload size: 1200 x 900 px (4:3) */}
        <img
          src={heroImage.url}
          alt="PANME illustration"
          width={1200}
          height={900}
          draggable={false}
          className="w-full max-w-[560px] aspect-[4/3] object-cover rounded-2xl drop-shadow-2xl select-none animate-in fade-in zoom-in-95 duration-700"
        />
      </div>
    </>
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

/* ---------------- REGISTER (no OTP) ---------------- */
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!agree) return setError("Please accept T&C and Privacy Policy.");
    if (!name.trim()) return setError("Enter your name.");
    if (!/^\d{10}$/.test(mobile)) return setError("Enter a valid 10-digit whatsapp number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (TURNSTILE_SITE_KEY && !turnstileToken) return setError("Please complete the security check.");

    setLoading(true);
    try {
      if (TURNSTILE_SITE_KEY) {
        await verifyCaptchaFn({ data: { turnstileToken } });
      }
      const metaData: Record<string, any> = { full_name: name, mobile };
      const { error: sErr } = await supabase.auth.signUp({
        email, password,
        options: { data: metaData, emailRedirectTo: `${window.location.origin}/` },
      });
      // Never auto-login after registration
      await supabase.auth.signOut().catch(() => {});
      if (sErr) throw sErr;
      setName(""); setMobile(""); setPassword("");
      resetTurnstile();
      await swalSuccess("Account created successfully! Please login to continue.");
      onSwitch();
    } catch (err: any) {
      resetTurnstile();
      setError(err?.message || "Registration failed");
      swalError(err?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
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

      <PrimaryBtn type="submit" disabled={loading || (TURNSTILE_SITE_KEY ? !turnstileToken : false)} compact>{loading ? "REGISTERING…" : "REGISTER"}</PrimaryBtn>

      <div className="text-center text-sm mt-4 text-slate-700">
        Have an account?{" "}
        <button type="button" onClick={onSwitch} className="font-bold underline cursor-pointer" style={{ color: BRAND }}>Login</button>
      </div>
    </form>
  );
}


/* ---------------- LOGIN (email + password only) ---------------- */
function LoginForm({ onSwitch, onForgot, onSuccess }: { onSwitch: () => void; onForgot: () => void; onSuccess: () => void }) {
  const verifyCaptchaFn = useServerFn(verifyCaptcha);
  const { token: turnstileToken, reset: resetTurnstile, widgetRef } = useTurnstile();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [keep, setKeep] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Enter a valid password.");
    if (TURNSTILE_SITE_KEY && !turnstileToken) return setError("Please complete the security check.");
    setLoading(true);
    try {
      if (TURNSTILE_SITE_KEY) {
        await verifyCaptchaFn({ data: { turnstileToken } });
      }
      const { error: sErr } = await supabase.auth.signInWithPassword({ email, password });
      if (sErr) throw sErr;
      if (!keep) window.addEventListener("beforeunload", () => supabase.auth.signOut(), { once: true });
      await swalSuccess("Login successful! Welcome back.");
      onSuccess();
    } catch (err: any) {
      resetTurnstile();
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ ["--brand" as any]: BRAND }}>
      <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Sign in to Account</h2>

      <form onSubmit={submit}>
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

        <label className="flex items-center gap-2 text-sm text-slate-700 mb-4 select-none cursor-pointer">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="w-4 h-4 accent-[var(--brand)] cursor-pointer" />
          Keep me signed in
        </label>

        {TURNSTILE_SITE_KEY && (
          <div className="mb-3 flex justify-center">
            <div ref={widgetRef} />
          </div>
        )}

        {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

        <PrimaryBtn type="submit" disabled={loading || (TURNSTILE_SITE_KEY ? !turnstileToken : false)}>{loading ? "LOGGING IN…" : "LOGIN"}</PrimaryBtn>

        <div className="text-center text-sm mt-5 text-slate-700">New to PANME?</div>
        <button type="button" onClick={onSwitch} className="mt-3 w-full h-12 rounded-md font-bold tracking-wide cursor-pointer"
          style={{ backgroundColor: "#d6ece4", color: BRAND }}>
          CREATE NEW ACCOUNT
        </button>
      </form>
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
