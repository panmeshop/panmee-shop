import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, XCircle, Wallet as WalletIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: Home,
});

const BRAND = "#0f5d4a";

function Home() {
  const [stats, setStats] = useState({ success: 0, rejected: 0, balance: 0 });
  const [activity, setActivity] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const [{ count: succ }, { count: rej }, { data: w }, { data: act }] = await Promise.all([
        supabase.from("pan_searches").select("*", { count: "exact", head: true }).eq("status", "success"),
        supabase.from("pan_searches").select("*", { count: "exact", head: true }).eq("status", "rejected"),
        supabase.from("wallets").select("balance").eq("user_id", u.user.id).maybeSingle(),
        supabase.from("pan_searches").select("*").order("created_at", { ascending: false }).limit(10),
      ]);
      setStats({ success: succ ?? 0, rejected: rej ?? 0, balance: Number(w?.balance ?? 0) });
      setActivity(act ?? []);
    })();
  }, []);

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Total Success PAN" value={stats.success} tone="green" />
        <StatCard icon={<XCircle className="w-5 h-5" />} label="Rejected PAN" value={stats.rejected} tone="red" />
        <StatCard icon={<WalletIcon className="w-5 h-5" />} label="Wallet Balance" value={`₹ ${stats.balance.toFixed(2)}`} tone="brand" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-slate-900">Today Activity</h2>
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
              {activity.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">No activity yet</td>
                </tr>
              ) : activity.map((r, i) => (
                <tr key={r.id} className="border-b border-slate-50">
                  <td className="py-3 pr-4">{i + 1}</td>
                  <td className="py-3 pr-4">{r.customer_name ?? "—"}</td>
                  <td className="py-3 pr-4 font-mono text-xs">{r.client_txn_id ?? "—"}</td>
                  <td className="py-3 pr-4">₹ {Number(r.amount ?? 0).toFixed(2)}</td>
                  <td className="py-3 pr-4">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="py-3 pr-4 text-slate-500">{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: any; tone: "green" | "red" | "brand" }) {
  const colors: Record<string, { bg: string; fg: string }> = {
    green: { bg: "#dcfce7", fg: "#15803d" },
    red: { bg: "#fee2e2", fg: "#b91c1c" },
    brand: { bg: "#d6ece4", fg: BRAND },
  };
  const c = colors[tone];
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: c.bg, color: c.fg }}>
          {icon}
        </div>
        <div className="text-sm text-slate-500 font-medium">{label}</div>
      </div>
      <div className="text-2xl font-extrabold text-slate-900">{value}</div>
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
