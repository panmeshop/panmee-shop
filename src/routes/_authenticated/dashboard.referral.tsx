import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Share2, Gift, Users, CheckCircle2, Clock, IndianRupee } from "lucide-react";
import { getReferralSummary, listReferrals } from "@/lib/referral.functions";
import { swalSuccess, swalError } from "@/lib/swal";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard/referral")({
  component: ReferralPage,
});

const BRAND = "#0f5d4a";

type Summary = {
  code: string;
  rewardAmount: number;
  totalSignups: number;
  totalPaid: number;
  totalPending: number;
  totalEarned: number;
};

type Item = {
  id: string;
  referred_name: string;
  referred_email: string;
  status: string;
  reward_amount: number | null;
  created_at: string;
  paid_at: string | null;
};

function ReferralPage() {
  const summaryFn = useServerFn(getReferralSummary);
  const listFn = useServerFn(listReferrals);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, l] = await Promise.all([summaryFn(), listFn()]);
        setSummary(s);
        setItems(l.items);
      } catch (e: any) {
        swalError(e?.message || "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const link = summary?.code
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/?ref=${summary.code}`
    : "";

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      await swalSuccess(`${label} copied!`);
    } catch {
      swalError("Copy failed");
    }
  };

  const share = async () => {
    if (!link) return;
    const shareData = {
      title: "Join PAN Finder",
      text: `Sign up on PAN Finder with my referral code ${summary?.code} and let's both benefit!`,
      url: link,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await copy(link, "Link");
      }
    } catch {/* user cancelled */}
  };

  return (
    <div className="flex flex-col h-[calc(100vh-0rem)] max-w-5xl mx-auto w-full">
      <div className="px-6 md:px-8 pt-6 pb-4 shrink-0">
        <h1 className="text-2xl font-extrabold text-slate-900 mb-4">Refer & Earn</h1>

        {loading || !summary ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : (
          <div
            className="rounded-2xl p-6 text-white shadow-lg relative overflow-hidden"
            style={{ background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 60%, #126a54 100%)` }}
          >
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs uppercase tracking-wider opacity-80 flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5" /> Reward per referral
                </div>
                <div className="mt-1 flex items-center gap-1">
                  <IndianRupee className="w-7 h-7" />
                  <span className="text-4xl md:text-5xl font-extrabold">
                    {summary.rewardAmount.toFixed(2)}
                  </span>
                </div>
                <div className="text-xs opacity-80 mt-1">
                  Credited when your friend completes their first PAN search
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs uppercase tracking-wider opacity-80">Total Earned</div>
                <div className="text-3xl font-extrabold">₹{summary.totalEarned.toFixed(2)}</div>
              </div>
            </div>

            <div className="mt-5 bg-white/10 backdrop-blur rounded-xl p-4 border border-white/20">
              <div className="text-[11px] uppercase tracking-wider opacity-80 mb-1">Your code</div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="text-2xl font-extrabold tracking-[0.2em] bg-white text-[color:var(--b)] px-3 py-1.5 rounded-lg"
                     style={{ ["--b" as any]: BRAND }}>
                  {summary.code}
                </div>
                <button
                  onClick={() => copy(summary.code, "Code")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy
                </button>
                <button
                  onClick={share}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[color:var(--b)] hover:bg-white/90 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                  style={{ ["--b" as any]: BRAND }}
                >
                  <Share2 className="w-3.5 h-3.5" /> Share Link
                </button>
              </div>
              <div className="mt-2 text-[11px] opacity-80 break-all font-mono">{link}</div>
            </div>
          </div>
        )}
      </div>

      <div className="px-6 md:px-8 pb-3 shrink-0">
        {loading || !summary ? (
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <Stat icon={Users} label="Signups" value={summary.totalSignups} color="text-slate-700" />
            <Stat icon={CheckCircle2} label="Paid" value={summary.totalPaid} color="text-emerald-600" />
            <Stat icon={Clock} label="Pending" value={summary.totalPending} color="text-amber-600" />
          </div>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-6 md:px-8 pb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-3 sticky top-0 bg-white/80 backdrop-blur py-2 -mx-2 px-2 z-10">
          Referral History
        </h2>
        {loading ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : items.length === 0 ? (
          <div className="text-sm text-slate-500 bg-white rounded-xl border border-slate-200 p-4">
            No referrals yet. Share your code to start earning!
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {items.map((r) => {
              const paid = r.status === "paid";
              const date = new Date(paid && r.paid_at ? r.paid_at : r.created_at);
              return (
                <div key={r.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {paid ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                    ) : (
                      <Clock className="w-5 h-5 shrink-0 text-amber-600" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {r.referred_name || r.referred_email || "User"}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {paid ? "First search completed" : "Signed up — awaiting first search"}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    {paid ? (
                      <div className="font-extrabold text-emerald-600">
                        +₹{Number(r.reward_amount ?? 0).toFixed(2)}
                      </div>
                    ) : (
                      <div className="text-xs uppercase font-bold text-amber-600">Pending</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3 flex items-center gap-3">
      <Icon className={`w-5 h-5 ${color}`} />
      <div>
        <div className="text-[11px] uppercase tracking-wider text-slate-500">{label}</div>
        <div className="text-xl font-extrabold text-slate-900">{value}</div>
      </div>
    </div>
  );
}
