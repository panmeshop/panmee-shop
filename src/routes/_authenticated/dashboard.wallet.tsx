import { createFileRoute, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  ArrowDownCircle,
  ArrowUpCircle,
  RotateCcw,
  QrCode,
  Zap,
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

function AddMoneyPanel({ onPaid }: { onPaid: () => void }) {
  const [amount, setAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [minAmt, setMinAmt] = useState<number>(1);
  const [order, setOrder] = useState<{
    merchantOrderId: string;
    payableAmount: number;
    qrBase64: string | null;
    upiUri: string | null;
    paymentUrl: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const allPresets = [100, 300, 500, 1000];
  const presets = allPresets.filter((p) => p >= minAmt);
  const runCreate = useServerFn(createTopup);
  const runVerify = useServerFn(verifyTopup);
  const settledRef = useRef(false);

  useEffect(() => {
    let active = true;
    const fetchMin = async () => {
      const { data } = await supabase.rpc("get_min_topup");
      if (!active) return;
      const v = Number(data ?? 1);
      setMinAmt(Number.isFinite(v) && v >= 1 ? v : 1);
    };
    fetchMin();
    const id = setInterval(fetchMin, 5000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  // Poll the gateway while a QR is on screen so the wallet settles on its own.
  useEffect(() => {
    if (!order) return;
    settledRef.current = false;
    const tick = async () => {
      if (settledRef.current) return;
      try {
        const res: any = await runVerify({
          data: { merchantOrderId: order.merchantOrderId },
        });
        const st = String(res?.status ?? "pending");
        if (st === "paid") {
          settledRef.current = true;
          setOrder(null);
          setAmount("");
          onPaid();
          swalSuccess(`₹${Number(res.amount ?? order.payableAmount).toFixed(2)} added to your wallet!`);
        } else if (st === "failed" || st === "expired") {
          settledRef.current = true;
          setOrder(null);
          onPaid();
          swalError(
            st === "expired"
              ? "Payment session expired. Please create a new order."
              : "Payment failed. Please try again.",
          );
        }
      } catch {
        /* keep polling */
      }
    };
    const id = setInterval(tick, 4000);
    return () => clearInterval(id);
  }, [order?.merchantOrderId]);

  const createOrder = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return swalError("Enter a valid amount");
    if (amt < minAmt) return swalError(`Minimum top-up is ₹${minAmt}`);

    setLoading(true);
    try {
      const res: any = await runCreate({ data: { amount: amt } });
      if (!res?.merchantOrderId) throw new Error("Could not create payment order");
      setOrder({
        merchantOrderId: res.merchantOrderId,
        payableAmount: Number(res.payableAmount ?? amt),
        qrBase64: res.qrBase64 ?? null,
        upiUri: res.upiUri ?? null,
        paymentUrl: res.paymentUrl,
      });
      onPaid();
    } catch (e: any) {
      const msg = String(e?.message ?? "Failed to start payment");
      const m = msg.match(/min_topup_(\d+(?:\.\d+)?)/);
      swalError(m ? `Minimum top-up is ₹${m[1]}` : msg);
    } finally {
      setLoading(false);
    }
  };

  const checkNow = async () => {
    if (!order) return;
    setChecking(true);
    try {
      const res: any = await runVerify({ data: { merchantOrderId: order.merchantOrderId } });
      const st = String(res?.status ?? "pending");
      if (st === "paid") {
        settledRef.current = true;
        setOrder(null);
        setAmount("");
        onPaid();
        swalSuccess(`₹${Number(res.amount ?? order.payableAmount).toFixed(2)} added to your wallet!`);
      } else if (st === "failed" || st === "expired") {
        settledRef.current = true;
        setOrder(null);
        onPaid();
        swalError(
          st === "expired"
            ? "Payment session expired. Please create a new order."
            : "Payment failed. Please try again.",
        );
      } else {
        swalInfo("Payment not received yet. Please complete the UPI payment.");
      }
    } catch (e: any) {
      swalError(e?.message ?? "Could not check payment");
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div
        className="px-4 sm:px-5 py-3 flex items-center justify-between text-white"
        style={{ background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 70%)` }}
      >
        <div>
          <div className="font-extrabold text-sm sm:text-base flex items-center gap-2">
            <Plus className="w-4 h-4" /> Add Wallet Balance
          </div>
          <div className="text-[11px] opacity-80">Secure UPI Payment · QR on this page</div>
        </div>
        <QrCode className="w-6 h-6 opacity-90" />
      </div>

      <div className="p-4 sm:p-5 grid gap-5 md:grid-cols-2">
        {/* Left: amount */}
        <div>
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
            Enter Amount <span className="text-slate-400 font-normal normal-case">(min ₹{minAmt})</span>
          </label>
          <div className="relative mt-2">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder={`Minimum ₹${minAmt}`}
              disabled={!!order}
              className="w-full h-11 pl-8 pr-3 rounded-lg border border-slate-300 outline-none focus:border-[var(--b)] focus:ring-2 focus:ring-[var(--b)]/20 disabled:bg-slate-100"
              style={{ ["--b" as any]: BRAND }}
            />
          </div>

          <div className="grid grid-cols-4 gap-2 mt-3">
            {presets.map((p) => {
              const selected = Number(amount) === p;
              return (
                <button
                  key={p}
                  onClick={() => setAmount(String(p))}
                  disabled={!!order}
                  className={`h-9 rounded-lg text-xs font-bold border-2 transition-all cursor-pointer disabled:opacity-50 ${
                    selected ? "text-white shadow-md scale-[0.97]" : "text-slate-700 bg-white"
                  }`}
                  style={
                    selected ? { background: BRAND, borderColor: BRAND } : { borderColor: "#d6ece4" }
                  }
                >
                  ₹{p}
                </button>
              );
            })}
          </div>

          {!order ? (
            <button
              onClick={createOrder}
              disabled={loading || !amount}
              className="mt-4 w-full h-12 rounded-lg font-bold text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              style={{ background: BRAND }}
            >
              {loading ? (
                "CREATING…"
              ) : (
                <>
                  <Zap className="w-4 h-4" /> Create Payment Order
                </>
              )}
            </button>
          ) : (
            <div className="mt-4 space-y-2">
              {order.upiUri && (
                <a
                  href={order.upiUri}
                  className="w-full h-12 rounded-lg font-bold text-white cursor-pointer flex items-center justify-center gap-2 md:hidden"
                  style={{ background: BRAND }}
                >
                  <span>PAY ₹{order.payableAmount.toFixed(2)}</span>
                  <div className="flex items-center gap-1.5">
                    {[phonepeLogo, gpayLogo, paytmLogo].map((src, i) => (
                      <div
                        key={i}
                        className="w-5 h-5 rounded-full bg-white flex items-center justify-center shadow-sm"
                      >
                        <img src={src} alt="UPI app" className="w-3.5 h-3.5 object-contain" />
                      </div>
                    ))}
                  </div>
                </a>
              )}
              <button
                onClick={checkNow}
                disabled={checking}
                className="w-full h-11 rounded-lg font-bold border-2 cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                style={{ borderColor: BRAND, color: BRAND }}
              >
                <RotateCcw className={`w-4 h-4 ${checking ? "animate-spin" : ""}`} />
                {checking ? "Checking…" : "I have paid — Check status"}
              </button>
              <button
                onClick={() => {
                  setOrder(null);
                  onPaid();
                }}
                className="w-full h-9 rounded-lg text-xs font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <p className="mt-3 text-[11px] text-slate-500">
            <b className="text-slate-700">Note:</b> Minimum wallet recharge amount is ₹{minAmt}. Wallet
            updates automatically after payment.
          </p>
        </div>

        {/* Right: QR */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col items-center justify-center min-h-[210px]">
          {order ? (
            <>
              {order.qrBase64 ? (
                <img
                  src={order.qrBase64}
                  alt="UPI payment QR code"
                  className="w-40 h-40 sm:w-44 sm:h-44 rounded-lg bg-white p-2 border border-slate-200"
                />
              ) : (
                <a
                  href={order.paymentUrl}
                  className="text-sm font-semibold underline"
                  style={{ color: BRAND }}
                >
                  Open payment page
                </a>
              )}
              <div className="mt-3 text-center">
                <div className="text-sm font-extrabold text-slate-900">
                  Pay ₹{order.payableAmount.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Scan with any UPI app · waiting for payment
                </div>
                <div className="mt-1 text-[10px] font-mono text-slate-400">
                  {order.merchantOrderId}
                </div>
              </div>
            </>
          ) : (
            <>
              <QrCode className="w-16 h-16 text-slate-300" />
              <div className="mt-2 text-sm font-bold text-slate-700">Payment QR</div>
              <div className="text-[11px] text-slate-500 text-center">
                Create order to generate QR code
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
