import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Search } from "lucide-react";
import { swalError, swalSuccess } from "@/lib/swal";
import { panSearch, PAN_FINDER_CHARGE } from "@/lib/pan.functions";

export const Route = createFileRoute("/_authenticated/dashboard/pan-finder")({
  component: PanFinder,
});

const BRAND = "#0f5d4a";

function newIdempotencyKey() {
  // Robust idempotency key for refresh/retry protection.
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return "TXN_" + rand.replace(/-/g, "");
}

function PanFinder() {
  const [aadhaar, setAadhaar] = useState("");
  const [loading, setLoading] = useState(false);
  const runSearch = useServerFn(panSearch);
  // Stable per-submit idempotency key — only rotated on success/failure resolution.
  const keyRef = useRef<string>(newIdempotencyKey());

  const search = async () => {
    if (!/^\d{12}$/.test(aadhaar)) return swalError("Enter a valid 12-digit Aadhaar number");
    if (loading) return;
    setLoading(true);
    try {
      const res = await runSearch({ data: { aadhaar, clientTxnId: keyRef.current } });
      if (res.reused) {
        await swalSuccess("This request was already submitted. Check your PAN List for the result.");
      } else {
        await swalSuccess(
          `Search submitted! ₹${PAN_FINDER_CHARGE} debited from your wallet. Result will appear in your PAN List shortly.`,
        );
      }
      setAadhaar("");
      keyRef.current = newIdempotencyKey();
    } catch (e: any) {
      swalError(e?.message ?? "Search failed");
      // keep the same key so a retry of the same submission stays idempotent
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto animate-in fade-in duration-500">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">PAN Finder</h1>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8">
        <label className="block text-sm font-semibold text-slate-800 mb-2 text-center">
          Aadhaar Number
        </label>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
          value={aadhaar}
          onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, "").slice(0, 12))}
          placeholder="Enter 12-digit Aadhaar number"
          className="w-full h-12 px-4 rounded-lg border border-slate-300 outline-none text-base text-center tracking-[0.25em] font-semibold focus:border-[var(--b)] focus:ring-2 focus:ring-[var(--b)]/20"
          style={{ ["--b" as any]: BRAND }}
        />
        <p className="mt-2 text-xs text-slate-500 text-center">
          Charge per search: <span className="font-semibold text-slate-700">₹{PAN_FINDER_CHARGE}</span>
        </p>
        <button
          onClick={search}
          disabled={loading || aadhaar.length !== 12}
          className="mt-4 w-full h-12 rounded-lg font-bold text-white cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          style={{ background: BRAND }}
        >
          <Search className="w-4 h-4" />
          {loading ? "SEARCHING…" : "SEARCH"}
        </button>
      </div>
    </div>
  );
}
