import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, XCircle, Wallet as WalletIcon, Bell } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getNotification } from "@/lib/notification.functions";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: Home,
});

const BRAND = "#0f5d4a";

function Home() {
  const [stats, setStats] = useState({ success: 0, rejected: 0, balance: 0 });
  const [activity, setActivity] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notif, setNotif] = useState<{ enabled: boolean; banner: string; version: number } | null>(null);
  const [showNotif, setShowNotif] = useState(false);
  const [closingNotif, setClosingNotif] = useState(false);
  const getNotifFn = useServerFn(getNotification);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const [{ count: succ }, { count: rej }, { data: w }, { data: act }] = await Promise.all([
        supabase.from("pan_searches").select("*", { count: "exact", head: true }).eq("user_id", u.user.id).eq("status", "success"),
        supabase.from("pan_searches").select("*", { count: "exact", head: true }).eq("user_id", u.user.id).eq("status", "rejected"),
        supabase.from("wallets").select("balance").eq("user_id", u.user.id).maybeSingle(),
        supabase.from("pan_searches").select("*").eq("user_id", u.user.id).order("created_at", { ascending: false }).limit(5),
      ]);
      setStats({ success: succ ?? 0, rejected: rej ?? 0, balance: Number(w?.balance ?? 0) });
      setActivity(act ?? []);
      setLoading(false);
    })();
  }, []);

  // Notification banner: fetch + realtime + 1s delayed popup
  useEffect(() => {
    let cancelled = false;
    let popupTimer: ReturnType<typeof setTimeout> | null = null;

    const load = async () => {
      try {
        const n = await getNotifFn();
        if (cancelled) return;
        setNotif(n);
        if (n.enabled && n.banner) {
          if (popupTimer) clearTimeout(popupTimer);
          popupTimer = setTimeout(() => {
            if (!cancelled) setShowNotif(true);
          }, 1000);
        } else {
          setShowNotif(false);
        }
      } catch {
        // silent
      }
    };

    load();

    const channel = supabase
      .channel("app_settings_notif")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        (payload: any) => {
          const key = payload?.new?.key ?? payload?.old?.key;
          if (key === "notif_enabled" || key === "notif_banner" || key === "notif_version") {
            load();
          }
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      if (popupTimer) clearTimeout(popupTimer);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hide popup immediately if admin disables while it's open
  useEffect(() => {
    if (!notif?.enabled || !notif?.banner) setShowNotif(false);
  }, [notif?.enabled, notif?.banner]);


  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-6xl mx-auto animate-in fade-in duration-500">
      <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-4 sm:mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {loading ? (
          <>
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </>
        ) : (
          <>
            <StatCard
              icon={<CheckCircle2 className="w-6 h-6" />}
              label="Total Success PAN"
              value={stats.success}
              gradient="linear-gradient(135deg, #065f46 0%, #10b981 100%)"
              delay={0}
            />
            <StatCard
              icon={<XCircle className="w-6 h-6" />}
              label="Rejected PAN"
              value={stats.rejected}
              gradient="linear-gradient(135deg, #7f1d1d 0%, #ef4444 100%)"
              delay={100}
            />
            <StatCard
              icon={<WalletIcon className="w-6 h-6" />}
              label="Wallet Balance"
              value={`₹ ${stats.balance.toFixed(2)}`}
              gradient={`linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 100%)`}
              delay={200}
            />
          </>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Today Activity</h2>
          <span className="text-xs text-slate-500">Latest 5</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-slate-500 text-left">
                <th className="py-2 pr-4 font-semibold">#</th>
                <th className="py-2 pr-4 font-semibold">Customer Name</th>
                <th className="py-2 pr-4 font-semibold">Client Txn ID</th>
                <th className="py-2 pr-4 font-semibold">Amount</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 pr-4 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="border-t border-slate-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-slate-50">
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="py-3 pr-4"><Skeleton className="h-4 w-full" /></td>
                    ))}
                  </tr>
                ))
              ) : activity.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">No activity yet</td>
                </tr>
              ) : activity.map((r, i) => (
                <tr key={r.id} className="border-b border-slate-50 animate-in fade-in slide-in-from-bottom-2" style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}>
                  <td className="py-3 pr-4">{i + 1}</td>
                  <td className="py-3 pr-4">{r.customer_name ?? "—"}</td>
                  <td className="py-3 pr-4 font-mono text-xs">{r.client_txn_id ?? "—"}</td>
                  <td className="py-3 pr-4">₹ {Number(r.amount ?? 0).toFixed(2)}</td>
                  <td className="py-3 pr-4"><StatusPill status={r.status} /></td>
                  <td className="py-3 pr-4 text-slate-500">{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(showNotif || closingNotif) && notif?.banner && !notif.banner.startsWith("data:") && (
        <div
          className={`fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm ${
            closingNotif ? "animate-out fade-out duration-200" : "animate-in fade-in duration-200"
          }`}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden ${
              closingNotif ? "animate-out zoom-out-95 fade-out duration-200" : "animate-in zoom-in-95 duration-200"
            }`}
          >
            <div className="bg-gradient-to-r from-[#104e3d] to-[#1a7a5e] px-5 py-4 flex items-center gap-2 text-white">
              <Bell className="w-5 h-5" />
              <span className="font-bold text-lg">Notification</span>
            </div>
            <div className="p-6 bg-gradient-to-b from-white to-emerald-50/40 max-h-[60vh] overflow-y-auto">
              <p className="text-gray-800 text-[15px] sm:text-base leading-relaxed whitespace-pre-wrap break-words">
                {notif.banner}
              </p>
            </div>
            <div className="p-4 flex justify-center border-t bg-white">
              <button
                onClick={() => {
                  setClosingNotif(true);
                  setShowNotif(false);
                  setTimeout(() => setClosingNotif(false), 200);
                }}
                className="bg-[#104e3d] text-white px-10 py-2.5 rounded-lg font-semibold cursor-pointer hover:bg-[#0d3f31] transition-colors"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, gradient, delay }: { icon: React.ReactNode; label: string; value: any; gradient: string; delay: number }) {
  return (
    <div
      className="group relative rounded-xl p-5 text-white shadow-lg overflow-hidden cursor-default transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl animate-in fade-in slide-in-from-bottom-3"
      style={{ background: gradient, animationDelay: `${delay}ms`, animationFillMode: "backwards" }}
    >
      <div
        aria-hidden
        className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10 transition-transform duration-500 group-hover:scale-125"
      />
      <div className="relative flex items-center gap-3 mb-3">
        <div className="w-11 h-11 rounded-lg flex items-center justify-center bg-white/20 backdrop-blur-sm transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
          {icon}
        </div>
        <div className="text-sm font-semibold opacity-90">{label}</div>
      </div>
      <div className="relative text-3xl font-extrabold tracking-tight">{value}</div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    success: "bg-green-100 text-green-700",
    rejected: "bg-red-100 text-red-700",
    pending: "bg-amber-100 text-amber-700",
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] ?? "bg-slate-100 text-slate-700"}`}>{status}</span>;
}
