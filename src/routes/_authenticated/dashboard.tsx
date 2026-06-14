import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, Wallet, Search, List, LogOut, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { swalSuccess } from "@/lib/swal";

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
    <div className="h-screen w-screen flex bg-[#f4f8f6] overflow-hidden">
      {/* SIDEBAR (fixed, no scroll) */}
      <aside className="w-64 shrink-0 h-full bg-white border-r border-slate-200 flex flex-col">
        <div className="px-5 py-5 flex items-center gap-2.5 border-b border-slate-100">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: SOFT, color: BRAND }}>
            <ShieldCheck className="w-5 h-5" />
          </div>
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
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition"
                style={
                  active
                    ? { background: SOFT, color: BRAND }
                    : { color: "#334155" }
                }
              >
                <Icon className="w-5 h-5" />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 h-full overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
