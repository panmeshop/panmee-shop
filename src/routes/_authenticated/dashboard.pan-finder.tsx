import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { swalError, swalSuccess } from "@/lib/swal";

export const Route = createFileRoute("/_authenticated/dashboard/pan-finder")({
  component: PanFinder,
});

const BRAND = "#0f5d4a";

function PanFinder() {
  const [aadhaar, setAadhaar] = useState("");
  const [loading, setLoading] = useState(false);

  const search = async () => {
    if (!/^\d{12}$/.test(aadhaar)) return swalError("Enter a valid 12-digit Aadhaar number");
    setLoading(true);
    try {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Not authenticated");
      await supabase.from("pan_searches").insert({
        user_id: u.user.id,
        aadhaar_last4: aadhaar.slice(-4),
        status: "pending",
        client_txn_id: "TXN" + Date.now(),
      });
      await swalSuccess("Search submitted! Result will appear in your PAN List shortly.");
      setAadhaar("");
    } catch (e: any) {
      swalError(e?.message ?? "Search failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto animate-in fade-in duration-500">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">PAN Finder</h1>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8">
        <label className="block text-sm font-semibold text-slate-800 mb-2">Aadhaar Number</label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={12}
          value={aadhaar}
          onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, "").slice(0, 12))}
          placeholder="Enter 12-digit Aadhaar number"
          className="w-full h-12 px-4 rounded-lg border border-slate-300 outline-none text-base tracking-wider focus:border-[var(--b)] focus:ring-2 focus:ring-[var(--b)]/20"
          style={{ ["--b" as any]: BRAND }}
        />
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
