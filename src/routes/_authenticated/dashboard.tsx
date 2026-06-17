import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, Wallet, Search, List, LogOut, Headset, Mail, Phone } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { swalSuccess } from "@/lib/swal";
import panLogo from "@/assets/pan-logo.asset.json";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardLayout,
});

const BRAND = "#0f5d4a";
const SOFT = "#d6ece4";

function DashboardLayout() {
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  const logout = async () => {
    await supabase.auth.signOut();
    await swalSuccess("Logged out successfully!");
    navigate({ to: "/" }).catch(() => {});
  };

  const nav = [
    { to: "/dashboard", label: "Home", icon: LayoutGrid, exact: true },
    { to: "/dashboard/wallet", label: "Wallet", icon: Wallet },
    { to: "/dashboard/pan-finder", label: "PAN Finder", icon: Search },
    { to: "/dashboard/pan-list", label: "PAN List", icon: List },
  ];

  const isActive = (to: string, exact?: boolean) => (exact ? path === to : path.startsWith(to));

  return (
    <div className="h-screen w-screen flex bg-[#e3f1ea] overflow-hidden">
      <aside className="w-64 shrink-0 h-full bg-white border-r border-slate-200 flex flex-col">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-100">
          <img
            src={panLogo.url}
            alt="PAN Finder"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-[#d6ece4] transition-transform duration-300 hover:scale-110 hover:rotate-6"
          />
          <span className="text-lg font-extrabold text-slate-900">PAN Finder</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map((n) => {
            const active = isActive(n.to, n.exact);
            const Icon = n.icon;
            return (
              <Link
                key={n.to}
                to={n.to}
                className="group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold overflow-hidden transition-all duration-300 hover:translate-x-1"
                style={active ? { background: SOFT, color: BRAND } : { color: "#334155" }}
              >
                <span
                  className="absolute inset-y-0 left-0 w-1 rounded-r-full transition-all duration-300 group-hover:w-1.5"
                  style={{ background: active ? BRAND : "transparent" }}
                />
                <span
                  aria-hidden
                  className="absolute inset-0 -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out"
                  style={{ background: SOFT, opacity: active ? 0 : 0.6 }}
                />
                <Icon className="w-5 h-5 relative z-10 transition-transform duration-300 group-hover:scale-110" />
                <span className="relative z-10">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <SupportSection />

        <div className="p-3 border-t border-slate-100">
          <button
            onClick={logout}
            className="group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer transition-all duration-300 hover:translate-x-1"
          >
            <LogOut className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 h-full overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.13 1.558 5.931L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function SupportSection() {
  const [open, setOpen] = useState(false);

  return (
    <div className="px-3 mb-2">
      <button
        onClick={() => setOpen((v) => !v)}
        className="group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold overflow-hidden transition-all duration-300 hover:translate-x-1"
        style={{ color: "#334155" }}
      >
        <span
          aria-hidden
          className="absolute inset-0 -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out"
          style={{ background: SOFT, opacity: 0.6 }}
        />
        <Headset className="w-5 h-5 relative z-10 transition-transform duration-300 group-hover:scale-110" />
        <span className="relative z-10">Support</span>
        <span
          className={`ml-auto relative z-10 text-xs transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        >
          ▼
        </span>
      </button>

      {open && (
        <div className="mt-2 mx-1 rounded-xl border border-[#d6ece4] bg-gradient-to-br from-white to-[#f4faf7] p-4 shadow-sm animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-start gap-3 mb-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0f5d4a]/10">
              <Mail className="h-4 w-4 text-[#0f5d4a]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Email</p>
              <p className="text-sm font-semibold text-slate-800 truncate">shop.panme@gmail.com</p>
            </div>
          </div>

          <div className="h-px bg-[#d6ece4] mb-3" />

          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-green-50">
              <WhatsAppIcon className="h-4 w-4 text-green-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-green-700">WhatsApp only</p>
              <p className="text-sm font-semibold text-slate-800">+919394723921</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
