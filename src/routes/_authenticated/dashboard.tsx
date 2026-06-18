import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, Wallet, Search, List, LogOut, Headset, Shield, Gift } from "lucide-react";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { swalSuccess } from "@/lib/swal";
import panLogo from "@/assets/pan-logo.asset.json";
import { adminCheck } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardLayout,
});

const BRAND = "#0f5d4a";
const SOFT = "#d6ece4";

function DashboardLayout() {
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const checkFn = useServerFn(adminCheck);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkFn().then((r) => setIsAdmin(!!r.isAdmin)).catch(() => setIsAdmin(false));
  }, [checkFn]);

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
    { to: "/dashboard/referral", label: "Refer & Earn", icon: Gift },
    { to: "/dashboard/support", label: "Support", icon: Headset },
    ...(isAdmin ? [{ to: "/dashboard/admin", label: "Admin", icon: Shield }] : []),
  ];

  const isActive = (to: string, exact?: boolean) => (exact ? path === to : path.startsWith(to));

  return (
    <div className="h-screen w-screen flex bg-[#e3f1ea] overflow-hidden">
      <aside className="w-64 shrink-0 h-full bg-[#104e3d] border-r border-white/10 flex flex-col">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10">
          <img
            src={panLogo.url}
            alt="PAN Finder"
            className="w-10 h-10 rounded-full object-cover ring-2 ring-white/30 transition-transform duration-300 hover:scale-110 hover:rotate-6"
          />
          <span className="text-lg font-extrabold text-white">PAN Finder</span>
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
                style={active ? { background: "rgba(255,255,255,0.12)", color: "#fff" } : { color: "rgba(255,255,255,0.85)" }}
              >
                <span
                  className="absolute inset-y-0 left-0 w-1 rounded-r-full transition-all duration-300 group-hover:w-1.5"
                  style={{ background: active ? "#4ade80" : "transparent" }}
                />
                <span
                  aria-hidden
                  className="absolute inset-0 -translate-x-full group-hover:translate-x-0 transition-transform duration-300 ease-out"
                  style={{ background: "rgba(255,255,255,0.08)", opacity: active ? 0 : 1 }}
                />
                <Icon className="w-5 h-5 relative z-10 transition-transform duration-300 group-hover:scale-110" />
                <span className="relative z-10">{n.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            onClick={logout}
            className="group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-300 hover:bg-red-500/10 cursor-pointer transition-all duration-300 hover:translate-x-1"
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
