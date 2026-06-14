import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Plus, X, IndianRupee } from "lucide-react";
import { swalSuccess, swalError } from "@/lib/swal";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/dashboard/wallet")({
  component: WalletPage,
});

const BRAND = "#0f5d4a";

function WalletPage() {
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const load = async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { data } = await supabase.from("wallets").select("balance").eq("user_id", u.user.id).maybeSingle();
    setBalance(Number(data?.balance ?? 0));
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto animate-in fade-in duration-500">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">Wallet</h1>

      {loading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : (
        <div className="rounded-2xl p-7 text-white shadow-lg relative overflow-hidden animate-in fade-in slide-in-from-bottom-3 duration-500" style={{ background: `linear-gradient(135deg, #0d4a3c 0%, ${BRAND} 60%, #126a54 100%)` }}>
          <div className="text-sm uppercase tracking-wider opacity-80">Available Balance</div>
          <div className="mt-2 flex items-center gap-2">
            <IndianRupee className="w-8 h-8" />
            <span className="text-5xl font-extrabold">{balance.toFixed(2)}</span>
          </div>
          <button onClick={() => setOpen(true)} className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 bg-white rounded-lg font-bold cursor-pointer transition-transform hover:scale-105" style={{ color: BRAND }}>
            <Plus className="w-4 h-4" /> Add Money
          </button>
        </div>
      )}

      {open && <AddMoneyModal onClose={() => setOpen(false)} onAdded={() => { setOpen(false); load(); }} />}
    </div>
  );
}


function AddMoneyModal({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [amount, setAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const presets = [100, 300, 500, 1000];

  const add = async () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) return swalError("Enter a valid amount");
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not authenticated");
      const uid = u.user.id;
      // upsert wallet then add
      const { data: w } = await supabase.from("wallets").select("balance").eq("user_id", uid).maybeSingle();
      const newBal = Number(w?.balance ?? 0) + amt;
      if (w) {
        await supabase.from("wallets").update({ balance: newBal, updated_at: new Date().toISOString() }).eq("user_id", uid);
      } else {
        await supabase.from("wallets").insert({ user_id: uid, balance: newBal });
      }
      await supabase.from("wallet_transactions").insert({ user_id: uid, amount: amt, type: "credit", note: "Wallet top-up" });
      await swalSuccess(`₹${amt} added to your wallet!`);
      onAdded();
    } catch (e: any) {
      swalError(e?.message ?? "Failed to add money");
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl relative" style={{ background: "linear-gradient(180deg, #ffffff 0%, #f4f8f6 100%)" }}>
        <button onClick={onClose} className="absolute top-3 right-3 w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer">
          <X className="w-5 h-5 text-slate-600" />
        </button>
        <div className="p-6">
          <h3 className="text-xl font-extrabold text-slate-900 mb-1">Add Money</h3>
          <p className="text-sm text-slate-500 mb-5">Choose an amount or enter your own</p>

          <div className="grid grid-cols-2 gap-3 mb-4">
            {presets.map((p) => (
              <button
                key={p}
                onClick={() => setAmount(String(p))}
                className={`h-12 rounded-lg font-bold border-2 transition cursor-pointer ${Number(amount) === p ? "text-white" : "text-slate-700 bg-white"}`}
                style={Number(amount) === p ? { background: BRAND, borderColor: BRAND } : { borderColor: "#d6ece4" }}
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
            {loading ? "ADDING…" : "ADD MONEY"}
          </button>
        </div>
      </div>
    </div>
  );
}
