import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Search, ShieldCheck, Zap, Lock, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PAN Finder — Verify PAN & Aadhaar" },
      { name: "description", content: "Find & verify PAN and Aadhaar details instantly." },
    ],
  }),
  component: AuthPage,
});

const BRAND = "#0f5d4a"; // deep green from screenshot

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("register");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard" }).catch(() => {});
    });
  }, [navigate]);

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-white">
      {/* LEFT PANEL */}
      <div
        className="hidden md:flex md:w-1/2 h-full flex-col px-12 py-10 text-white"
        style={{
          background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 60%, #126a54 100%)`,
        }}
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold">PAN Finder</span>
        </div>

        <div className="mt-20">
          <h1 className="text-4xl font-extrabold leading-tight">
            Find &amp; verify PAN and Aadhaar details.
          </h1>
          <p className="mt-4 text-white/85 text-lg">Trace the truth.</p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 max-w-xl">
          <FeatureCard icon={<Search className="w-5 h-5" />} title="Instant PAN Finder" desc="Verify PAN details in seconds." />
          <FeatureCard icon={<ShieldCheck className="w-5 h-5" />} title="Aadhaar → PAN" desc="Find the PAN linked to an Aadhaar." />
          <FeatureCard icon={<Zap className="w-5 h-5" />} title="Real-time Results" desc="Fast, accurate identity lookups." />
          <FeatureCard icon={<Lock className="w-5 h-5" />} title="Bank-grade Security" desc="Your data stays private & encrypted." />
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 h-full flex items-center justify-center px-6 md:px-16 overflow-y-auto">
        <div className="w-full max-w-md">
          {mode === "register" ? (
            <RegisterForm onSwitch={() => setMode("login")} />
          ) : (
            <LoginForm onSwitch={() => setMode("register")} onSuccess={() => navigate({ to: "/dashboard" }).catch(() => {})} />
          )}
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-xl bg-white/8 border border-white/10 p-4 backdrop-blur-sm">
      <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center mb-3">{icon}</div>
      <div className="font-semibold">{title}</div>
      <div className="text-sm text-white/75 mt-1">{desc}</div>
    </div>
  );
}

// Map mobile -> synthetic email so we can use Supabase email/password without extra setup
const mobileToEmail = (m: string) => `${m.replace(/\D/g, "")}@panfinder.user`;

function Field({ label, children, right }: { label: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-1.5">
        <label className="text-sm font-medium text-slate-800">{label}</label>
        {right}
      </div>
      {children}
    </div>
  );
}

const inputCls =
  "w-full h-11 px-3 rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 outline-none focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand)]/20 transition";

function RegisterForm({ onSwitch }: { onSwitch: () => void }) {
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
    setError(null);
    setOk(null);
    if (!agree) return setError("Please accept T&C and Privacy Policy.");
    if (!/^\d{10}$/.test(mobile)) return setError("Enter a valid 10-digit mobile number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, mobile },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    setLoading(false);
    if (error) return setError(error.message);
    if (data.session) {
      window.location.href = "/dashboard";
    } else {
      setOk("Account created. Please check your email to confirm, then login.");
    }
  };

  return (
    <form onSubmit={submit} style={{ ["--brand" as any]: BRAND }}>
      <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Register new account</h2>

      <Field label="Name">
        <input className={inputCls} placeholder="Enter Your Name" value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field label="Mobile No.">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700 font-medium pointer-events-none select-none">+91</span>
          <input
            className={inputCls + " pl-12"}
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
            pattern="\d{10}"
            required
          />
        </div>
      </Field>
      <Field label="Email">
        <input type="email" className={inputCls} placeholder="Enter Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field label="Password">
        <div className="relative">
          <input
            type={showPw ? "text" : "password"}
            className={inputCls + " pr-10"}
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </Field>

      <label className="flex items-center gap-2 text-sm text-slate-800 mb-4 select-none">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="w-4 h-4 accent-[var(--brand)]" />
        <span>
          I agree to the following: <a className="font-semibold" style={{ color: BRAND }} href="#">T&amp;C</a> and{" "}
          <a className="font-semibold" style={{ color: BRAND }} href="#">Privacy Policy</a>
        </span>
      </label>

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}
      {ok && <div className="text-sm text-green-700 mb-3">{ok}</div>}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-12 rounded-md font-bold tracking-wide text-white disabled:opacity-60"
        style={{ backgroundColor: BRAND }}
      >
        {loading ? "PLEASE WAIT…" : "REGISTER"}
      </button>

      <div className="text-center text-sm mt-5 text-slate-700">
        Have an account?{" "}
        <button type="button" onClick={onSwitch} className="font-bold underline" style={{ color: BRAND }}>
          Login
        </button>
      </div>
    </form>
  );
}

function LoginForm({ onSwitch, onSuccess }: { onSwitch: () => void; onSuccess: () => void }) {
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [keep, setKeep] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{10}$/.test(mobile)) return setError("Enter a valid 10-digit mobile number.");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: mobileToEmail(mobile),
      password,
    });
    setLoading(false);
    if (error) return setError(error.message);
    // "Keep me logged in" — Supabase JS persists session in localStorage by default.
    // When unchecked, downgrade to sessionStorage-style behavior by clearing on unload.
    if (!keep) {
      const clear = () => supabase.auth.signOut();
      window.addEventListener("beforeunload", clear, { once: true });
    }
    onSuccess();
  };

  return (
    <form onSubmit={submit} style={{ ["--brand" as any]: BRAND }}>
      <h2 className="text-2xl font-extrabold text-slate-900 mb-6">Sign in to Account</h2>

      <Field label="Mobile No.">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-700 font-medium pointer-events-none select-none">+91</span>
          <input
            className={inputCls + " pl-12"}
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
            pattern="\d{10}"
            required
          />
        </div>
      </Field>

      <Field
        label="Password"
        right={
          <a href="#" className="text-sm font-semibold" style={{ color: BRAND }}>
            Forgot Password ?
          </a>
        }
      >
        <div className="relative">
          <input
            type={showPw ? "text" : "password"}
            className={inputCls + " pr-10"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500">
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </Field>

      <label className="flex items-center justify-center gap-2 text-sm text-slate-800 mb-4 select-none">
        <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="w-4 h-4 accent-[var(--brand)]" />
        Keep me logged in
      </label>

      {error && <div className="text-sm text-red-600 mb-3">{error}</div>}

      <button
        type="submit"
        disabled={loading}
        className="w-full h-12 rounded-md font-bold tracking-wide text-white disabled:opacity-60"
        style={{ backgroundColor: BRAND }}
      >
        {loading ? "PLEASE WAIT…" : "LOGIN"}
      </button>

      <div className="text-center text-sm mt-5 text-slate-700">New to PAN Finder?</div>
      <button
        type="button"
        onClick={onSwitch}
        className="mt-3 w-full h-12 rounded-md font-bold tracking-wide"
        style={{ backgroundColor: "#d6ece4", color: BRAND }}
      >
        CREATE NEW ACCOUNT
      </button>
    </form>
  );
}
