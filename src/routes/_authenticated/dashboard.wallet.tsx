import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Plus, X, IndianRupee, CheckCircle2, XCircle, Clock, ExternalLink } from "lucide-react";
import { swalSuccess, swalError, swalInfo } from "@/lib/swal";
import { Skeleton } from "@/components/ui/skeleton";
import { createTopup, verifyTopup } from "@/lib/topup.functions";

type WalletSearch = { topup?: "success" | "failed"; mid?: string };

export const Route = createFileRoute("/_authenticated/dashboard/wallet")({
  validateSearch: (s: Record<string, unknown>): WalletSearch => ({
    topup: s.topup === "success" || s.topup === "failed" ? s.topup : undefined,
    mid: typeof s.mid === "string" ? s.mid : undefined,
  }),
  component: WalletPage,
});

const BRAND = "#0f5d4a";

type Topup = {
  id: string;
  merchant_order_id: string;
  amount: number;
  status: string;
  payment_url: string | null;
  created_at: string;
  paid_at: string | null;
};

function WalletPage() {
  const search = useSearch({ from: "/_authenticated/dashboard/wallet" });
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [topups, setTopups] = useState<Topup[]>([]);
  const [open, setOpen] = useState(false);
  const runVerify = useServerFn(verifyTopup);
  const verifiedRef = useRef<Set<string>>(new Set());

  const load = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const [walletRes, topupsRes] = await Promise.all([
      supabase.from("wallets").select("balance").eq("user_id", u.user.id).maybeSingle(),
      supabase
        .from("wallet_topups")
        .select("id, merchant_order_id, amount, status, payment_url, created_at, paid_at")
        .eq("user_id", u.user.id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);
    setBalance(Number(walletRes.data?.balance ?? 0));
    const rows = (topupsRes.data ?? []) as Topup[];
    setTopups(rows);
    setLoading(false);

    // Auto-reconcile pending rows by asking the gateway. The server fn
    // credits the wallet atomically if the gateway reports "paid".
    for (const r of rows) {
      if (r.status === "pending" && !verifiedRef.current.has(r.merchant_order_id)) {
        verifiedRef.current.add(r.merchant_order_id);
        runVerify({ data: { merchantOrderId: r.merchant_order_id } }).catch(() => {});
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Realtime updates: wallet + topups
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const uid = u.user.id;
      channel = supabase
        .channel(`wallet-${uid}`)
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "wallets", filter: `user_id=eq.${uid}` },
          () => load(),
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "wallet_topups", filter: `user_id=eq.${uid}` },
          () => load(),
        )
        .subscribe();
    })();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  // Handle redirect back from gateway
  useEffect(() => {
    if (!search.mid) return;
    const key = `redirect:${search.mid}`;
    if (verifiedRef.current.has(key)) return;
    verifiedRef.current.add(key);
    (async () => {
      try {
        const res: any = await runVerify({ data: { merchantOrderId: search.mid! } });
        if (res.status === "paid") {
          await swalSuccess(`₹${res.amount} added to your wallet!`);
        } else if (res.status === "failed") {
          await swalError("Payment failed. Please try again.");
        } else if (res.status === "expired") {
          await swalError("Payment session expired. Please try again.");
        } else if (search.topup === "failed") {
          await swalError("Payment was not completed.");
        } else {
          await swalInfo("Payment is being processed. Your wallet will update automatically.");
        }
        load();
      } catch (e: any) {
        swalError(e?.message ?? "Could not verify payment");
      }
    })();
  }, [search.mid]);

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto animate-in fade-in duration-500">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Wallet</h1>

      {loading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : (
        <div
          className="rounded-2xl p-7 text-white shadow-lg relative overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-500"
          style={{ background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 60%, #126a54 100%)` }}
        >
          <div className="text-sm uppercase tracking-wider opacity-80">Available Balance</div>
          <div className="mt-2 flex items-center gap-2">
            <IndianRupee className="w-8 h-8" />
            <span className="text-5xl font-extrabold">{balance.toFixed(2)}</span>
          </div>
          <button
            onClick={() => setOpen(true)}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 bg-white rounded-lg font-bold cursor-pointer transition-transform hover:scale-105"
            style={{ color: BRAND }}
          >
            <Plus className="w-4 h-4" /> Add Money
          </button>
        </div>
      )}

      <div className="mt-8">
        <h2 className="text-lg font-bold text-slate-900 mb-3">Recent Top-ups</h2>
        {topups.length === 0 ? (
          <div className="text-sm text-slate-500 bg-white rounded-xl border border-slate-200 p-4">
            No top-ups yet.
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {topups.map((t) => (
              <TopupRow key={t.id} t={t} />
            ))}
          </div>
        )}
      </div>

      {open && <AddMoneyModal onClose={() => setOpen(false)} />}
    </div>
  );
}

function TopupRow({ t }: { t: Topup }) {
  const isPaid = t.status === "paid";
  const isPending = t.status === "pending";
  const isFailed = t.status === "failed" || t.status === "expired";
  const Icon = isPaid ? CheckCircle2 : isPending ? Clock : XCircle;
  const color = isPaid ? "text-emerald-600" : isPending ? "text-amber-600" : "text-red-600";

  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3 min-w-0">
        <Icon className={`w-5 h-5 shrink-0 ${color}`} />
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 truncate">
            ₹{Number(t.amount).toFixed(2)}
            <span className={`ml-2 text-xs font-bold uppercase ${color}`}>{t.status}</span>
          </div>
          <div className="text-xs text-slate-500 truncate font-mono">{t.merchant_order_id}</div>
        </div>
      </div>
      {isPending && t.payment_url && (
        <a
          href={t.payment_url}
          className="inline-flex items-center gap-1 text-xs font-semibold text-white px-3 py-1.5 rounded-md cursor-pointer"
          style={{ background: BRAND }}
        >
          Pay <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}

function AddMoneyModal({ onClose }: { onClose: () => void }) {
  const [amount, setAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const presets = [100, 300, 500, 1000];
  const runCreate = useServerFn(createTopup);

  const add = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return swalError("Enter a valid amount");
    setLoading(true);
    try {
      const res: any = await runCreate({ data: { amount: amt } });
      if (!res?.paymentUrl) throw new Error("No payment URL returned");
      window.location.assign(res.paymentUrl);
    } catch (e: any) {
      swalError(e?.message ?? "Failed to start payment");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl relative"
        style={{ background: "linear-gradient(180deg, #ffffff 0%, #f4f8f6 100%)" }}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5 text-slate-600" />
        </button>
        <div className="p-6">
          <h3 className="text-xl font-extrabold text-slate-900 mb-1">Add Money</h3>
          <p className="text-sm text-slate-500 mb-5">
            Pay securely via UPI — your wallet credits the moment payment is detected.
          </p>

          <div className="grid grid-cols-2 gap-3 mb-4">
            {presets.map((p) => (
              <button
                key={p}
                onClick={() => setAmount(String(p))}
                className={`h-12 rounded-lg font-bold border-2 transition cursor-pointer ${
                  Number(amount) === p ? "text-white" : "text-slate-700 bg-white"
                }`}
                style={
                  Number(amount) === p
                    ? { background: BRAND, borderColor: BRAND }
                    : { borderColor: "#d6ece4" }
                }
              >
                ₹ {p}
              </button>
            ))}
          </div>

          <label className="text-xs font-semibold text-slate-700">Custom amount</label>
          <div className="relative mt-1.5 mb-5">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter amount"
              className="w-full h-12 pl-8 pr-3 rounded-lg border border-slate-300 outline-none focus:border-[var(--b)] focus:ring-2 focus:ring-[var(--b)]/20"
              style={{ ["--b" as any]: BRAND }}
            />
          </div>

          <button
            onClick={add}
            disabled={loading || !amount}
            className="w-full h-12 rounded-lg font-bold text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: BRAND }}
          >
            {loading ? "REDIRECTING…" : "PAY WITH UPI"}
          </button>
        </div>
      </div>
    </div>
  );
}
