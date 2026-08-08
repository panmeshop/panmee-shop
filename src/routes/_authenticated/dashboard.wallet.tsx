import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  X,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  ArrowDownCircle,
  ArrowUpCircle,
  RotateCcw,
} from "lucide-react";
import { swalSuccess, swalError, swalInfo } from "@/lib/swal";
import { Skeleton } from "@/components/ui/skeleton";
import { createTopup, verifyTopup } from "@/lib/topup.functions";
import phonepeLogo from "@/assets/upi/phonepe.svg";
import gpayLogo from "@/assets/upi/gpay.svg";
import paytmLogo from "@/assets/upi/paytm.svg";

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

type Txn = {
  id: string;
  type: string;
  amount: number;
  status: string;
  note: string | null;
  created_at: string;
};

function WalletPage() {
  const search = useSearch({ from: "/_authenticated/dashboard/wallet" });
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<Topup[]>([]);
  const [txns, setTxns] = useState<Txn[]>([]);
  const [open, setOpen] = useState(false);
  const runVerify = useServerFn(verifyTopup);
  const verifiedRef = useRef<Set<string>>(new Set());
  const lastPopupRef = useRef<number>(0);
  const popupOnce = (fn: () => void) => {
    const now = Date.now();
    if (now - lastPopupRef.current < 15000) return;
    lastPopupRef.current = now;
    fn();
  };


  const load = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const [walletRes, topupsRes, txnRes] = await Promise.all([
      supabase.from("wallets").select("balance").eq("user_id", u.user.id).maybeSingle(),
      supabase
        .from("wallet_topups")
        .select("id, merchant_order_id, amount, status, payment_url, created_at, paid_at")
        .eq("user_id", u.user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("wallet_transactions")
        .select("id, type, amount, status, note, created_at")
        .eq("user_id", u.user.id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    setBalance(Number(walletRes.data?.balance ?? 0));
    const rows = (topupsRes.data ?? []) as Topup[];
    setTxns((txnRes.data ?? []) as Txn[]);
    setLoading(false);

    // Only show a top-up as "pending" if the gateway still says pending.
    // Anything already paid / failed / expired is resolved and hidden.
    const stillPending: Topup[] = [];
    await Promise.all(
      rows.map(async (r) => {
        try {
          const res: any = await runVerify({
            data: { merchantOrderId: r.merchant_order_id },
          });
          if (!res?.status || res.status === "pending") stillPending.push(r);
        } catch {
          stillPending.push(r);
        }
      }),
    );
    setPending(
      stillPending.sort(
        (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
      ),
    );
  };

  useEffect(() => {
    load();
  }, []);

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
          (payload: any) => {
            const b = Number((payload.new as any)?.balance);
            if (Number.isFinite(b)) setBalance(b);
            load();
          },
        )
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "wallet_topups", filter: `user_id=eq.${uid}` },
          () => load(),
        )
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "wallet_transactions", filter: `user_id=eq.${uid}` },
          (payload: any) => {
            const row = payload.new as Txn;
            const key = `txn:${row.id}`;
            if (!verifiedRef.current.has(key)) {
              verifiedRef.current.add(key);
              const t = String(row.type ?? "").toLowerCase();
              const note = String(row.note ?? "").toLowerCase();
              if ((t.includes("credit") || t.includes("topup")) && note.includes("top-up")) {
                popupOnce(() =>
                  swalSuccess(`₹${Number(row.amount).toFixed(2)} added to your wallet!`),
                );
              }

            }
            load();
          },
        )
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "wallet_transactions", filter: `user_id=eq.${uid}` },
          () => load(),
        )
        .subscribe();
    })();
    return () => {
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  // Fallback: while a top-up is pending, keep polling so the wallet updates
  // without any manual refresh even if realtime is unavailable.
  useEffect(() => {
    if (pending.length === 0) return;
    const id = setInterval(() => load(), 5000);
    return () => clearInterval(id);
  }, [pending.length]);


  useEffect(() => {
    if (!search.mid) return;
    const key = `redirect:${search.mid}`;
    if (verifiedRef.current.has(key)) return;
    verifiedRef.current.add(key);
    (async () => {
      try {
        const res: any = await runVerify({ data: { merchantOrderId: search.mid! } });
        if (res.status === "paid") {
          popupOnce(() => swalSuccess(`₹${res.amount} added to your wallet!`));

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
    <div className="flex flex-col h-full max-w-5xl mx-auto w-full">
      {/* Sticky header area: title + banner */}
      <div className="px-4 sm:px-6 md:px-8 pt-4 sm:pt-6 pb-4 shrink-0 bg-gradient-to-b from-slate-50 to-transparent">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-3 sm:mb-4">Wallet</h1>
        {loading ? (
          <Skeleton className="h-40 rounded-2xl" />
        ) : (
          <div
            className="rounded-2xl p-4 sm:p-6 text-white shadow-lg relative overflow-hidden"
            style={{ background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 60%, #126a54 100%)` }}
          >
            <div className="text-xs uppercase tracking-wider opacity-80">Available Balance</div>
            <div className="mt-1 flex items-center gap-2">
              <IndianRupee className="w-6 h-6 sm:w-7 sm:h-7" />
              <span className="text-3xl sm:text-4xl md:text-5xl font-extrabold">{balance.toFixed(2)}</span>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 bg-white rounded-lg font-bold cursor-pointer transition-transform hover:scale-105"
              style={{ color: BRAND }}
            >
              <Plus className="w-4 h-4" /> Add Money
            </button>
          </div>
        )}
      </div>

      {/* Scrollable history */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 md:px-8 pb-8">
        {pending.length > 0 && (
          <div className="mb-6">
            <h2 className="text-sm font-bold text-amber-700 mb-2 uppercase tracking-wide">
              Pending Payments
            </h2>
            <div className="bg-amber-50 rounded-xl border border-amber-200 divide-y divide-amber-100">
              {pending.map((t) => (
                <PendingRow key={t.id} t={t} />
              ))}
            </div>
          </div>
        )}

        <h2 className="text-lg font-bold text-slate-900 mb-3 sticky top-0 bg-white/80 backdrop-blur py-2 -mx-2 px-2 z-10">
          Transaction History
        </h2>
        {txns.length === 0 ? (
          <div className="text-sm text-slate-500 bg-white rounded-xl border border-slate-200 p-4">
            No transactions yet.
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {txns.map((tx) => (
              <TxnRow key={tx.id} tx={tx} />
            ))}
          </div>
        )}
      </div>

      {open && <AddMoneyModal onClose={() => setOpen(false)} onPaid={load} />}
    </div>
  );
}

function PendingRow({ t }: { t: Topup }) {
  return (
    <div className="flex items-center justify-between p-3">
      <div className="flex items-center gap-3 min-w-0">
        <Clock className="w-5 h-5 shrink-0 text-amber-600" />
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 truncate">
            ₹{Number(t.amount).toFixed(2)}
            <span className="ml-2 text-xs font-bold uppercase text-amber-600">Pending</span>
          </div>
          <div className="text-xs text-slate-500 truncate font-mono">{t.merchant_order_id}</div>
        </div>
      </div>
      {t.payment_url && (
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

function describeTxn(tx: Txn) {
  const t = tx.type.toLowerCase();
  if (t.includes("topup") || t === "credit") {
    return { label: "Wallet Top-up", reason: tx.note ?? "Money added to wallet", sign: "+", color: "text-emerald-600", Icon: ArrowDownCircle };
  }
  if (t.includes("refund")) {
    return { label: "Refund", reason: tx.note ?? "Search refunded — no data found", sign: "+", color: "text-blue-600", Icon: RotateCcw };
  }
  if (t.includes("debit") || t.includes("search")) {
    return { label: "PAN Search", reason: tx.note ?? "Aadhaar/PAN search charge", sign: "−", color: "text-red-600", Icon: ArrowUpCircle };
  }
  return { label: tx.type, reason: tx.note ?? "—", sign: "", color: "text-slate-600", Icon: CheckCircle2 };
}

function TxnRow({ tx }: { tx: Txn }) {
  const { label, reason, sign, color, Icon } = describeTxn(tx);
  const date = new Date(tx.created_at);
  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3 min-w-0">
        <Icon className={`w-5 h-5 shrink-0 ${color}`} />
        <div className="min-w-0">
          <div className="font-semibold text-slate-900 truncate">{label}</div>
          <div className="text-xs text-slate-500 truncate">{reason}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </div>
        </div>
      </div>
      <div className="text-right shrink-0 ml-3">
        <div className={`font-extrabold ${color}`}>
          {sign}₹{Number(tx.amount).toFixed(2)}
        </div>
        {(tx.status === "pending" || tx.status === "failed") && (
          <div className="text-[10px] uppercase font-bold text-slate-400">{tx.status}</div>
        )}
      </div>
    </div>
  );
}

function AddMoneyModal({ onClose, onPaid }: { onClose: () => void; onPaid: () => void }) {
  const [amount, setAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [minAmt, setMinAmt] = useState<number>(1);
  const allPresets = [100, 300, 500, 1000];
  const presets = allPresets.filter((p) => p >= minAmt);
  const runCreate = useServerFn(createTopup);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "min_topup_amount")
        .maybeSingle();
      if (!active) return;
      const v = Number(((data as any)?.value as any) ?? 1);
      setMinAmt(Number.isFinite(v) && v >= 1 ? v : 1);
    })();
    return () => {
      active = false;
    };
  }, []);

  const add = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return swalError("Enter a valid amount");
    if (amt < minAmt) return swalError(`Minimum top-up is ₹${minAmt}`);

    setLoading(true);
    try {
      const res: any = await runCreate({ data: { amount: amt } });
      if (res?.paymentUrl) {
        window.location.href = res.paymentUrl;
      } else {
        throw new Error("No payment URL returned");
      }
    } catch (e: any) {
      const msg = String(e?.message ?? "Failed to start payment");
      const m = msg.match(/min_topup_(\d+(?:\.\d+)?)/);
      swalError(m ? `Minimum top-up is ₹${m[1]}` : msg);
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl relative animate-in zoom-in-95 duration-200"
        style={{ background: "linear-gradient(180deg, #ffffff 0%, #f4f8f6 100%)" }}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5 text-slate-600" />
        </button>
        <div className="p-5">
          <h3 className="text-xl font-extrabold text-slate-900 mb-4">Add Money</h3>

          <div className="grid grid-cols-2 gap-3 mb-4 items-center">
            {presets.map((p) => {
              const selected = Number(amount) === p;
              return (
                <button
                  key={p}
                  onClick={() => setAmount(String(p))}
                  className={`rounded-lg font-bold border-2 transition-all cursor-pointer ${
                    selected ? "text-white h-10 shadow-md scale-[0.97]" : "text-slate-700 bg-white h-12"
                  }`}
                  style={
                    selected
                      ? { background: BRAND, borderColor: BRAND }
                      : { borderColor: "#d6ece4" }
                  }
                >
                  ₹ {p}
                </button>
              );
            })}
          </div>

          <label className="text-xs font-semibold text-slate-700">
            Custom amount <span className="text-slate-400 font-normal">(min ₹{minAmt})</span>
          </label>
          <div className="relative mt-1.5 mb-5">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder={`Enter amount (min ₹${minAmt})`}
              className="w-full h-12 pl-8 pr-3 rounded-lg border border-slate-300 outline-none focus:border-[var(--b)] focus:ring-2 focus:ring-[var(--b)]/20"
              style={{ ["--b" as any]: BRAND }}
            />
          </div>

          <button
            onClick={add}
            disabled={loading || !amount}
            className="w-full h-14 rounded-lg font-bold text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            style={{ background: BRAND }}
          >
            {loading ? (
              "OPENING…"
            ) : (
              <>
                <span className="text-base font-extrabold tracking-wide">PAY</span>
                <div className="flex items-center gap-1.5">
                  {[phonepeLogo, gpayLogo, paytmLogo].map((src, i) => (
                    <div
                      key={i}
                      className="w-6 h-6 rounded-full bg-white border border-white/30 flex items-center justify-center shadow-sm"
                    >
                      <img src={src} alt="UPI app" className="w-4 h-4 object-contain" />
                    </div>
                  ))}
                </div>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
