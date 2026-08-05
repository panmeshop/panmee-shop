import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Network, Check, Save, RefreshCw } from "lucide-react";
import { adminGetApiRoute, adminSetApiRoute } from "@/lib/admin.functions";
import { swalError, swalSuccess } from "@/lib/swal";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/dashboard/api-route")({
  component: ApiRoutePage,
});

const BRAND = "#0f5d4a";

const ROUTES = [
  { id: "A", name: "Route A", provider: "PanManager API", note: "Default provider — currently live." },
  { id: "B", name: "Route B", provider: "APIZONE Instant PAN Find", note: "Live provider — ready to use." },
  { id: "C", name: "Route C", provider: "Backup provider", note: "Slot ready — API details pending." },
];

function ApiRoutePage() {
  const getFn = useServerFn(adminGetApiRoute);
  const setFn = useServerFn(adminSetApiRoute);

  const [active, setActive] = useState("A");
  const [selected, setSelected] = useState("A");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const r = await getFn();
      setActive(r.route);
      setSelected(r.route);
    } catch (e: any) {
      swalError(e?.message ?? "Failed to load API route");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("app_settings_api_route")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        (payload: any) => {
          const key = payload?.new?.key ?? payload?.old?.key;
          if (key === "api_route_active" || key === "api_route_version") load();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    if (saving || selected === active) return;
    setSaving(true);
    try {
      const r = await setFn({ data: { route: selected } });
      setActive(r.route);
      await swalSuccess(`All PAN searches are now running on Route ${r.route}`);
    } catch (e: any) {
      swalError(e?.message ?? "Switch failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-3xl mx-auto animate-in fade-in duration-500">
      <div className="flex items-center gap-2 mb-1">
        <Network className="w-5 h-5" style={{ color: BRAND }} />
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Api Route</h1>
      </div>
      <p className="text-sm text-slate-500 mb-5">
        Choose which API provider handles all PAN Finder searches. Switching applies instantly to every new request.
      </p>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 py-6 justify-center">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading…
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {ROUTES.map((r) => {
                const isSelected = selected === r.id;
                const isActive = active === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelected(r.id)}
                    className={`w-full text-left rounded-xl border p-4 flex items-start gap-3 transition-all cursor-pointer ${
                      isSelected
                        ? "border-[var(--b)] bg-[var(--b)]/5 ring-2 ring-[var(--b)]/15"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                    style={{ ["--b" as any]: BRAND }}
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? "border-[var(--b)]" : "border-slate-300"
                      }`}
                      style={{ ["--b" as any]: BRAND }}
                    >
                      {isSelected && (
                        <span className="w-2.5 h-2.5 rounded-full" style={{ background: BRAND }} />
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">{r.name}</span>
                        <span className="text-xs text-slate-500">· {r.provider}</span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3" /> ACTIVE
                          </span>
                        )}
                      </span>
                      <span className="block mt-1 text-xs text-slate-500">{r.note}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={save}
              disabled={saving || selected === active}
              className="mt-5 w-full h-12 rounded-lg font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              style={{ background: BRAND }}
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? "SWITCHING…" : selected === active ? "SAVED" : `SWITCH TO ROUTE ${selected}`}
            </button>

            <p className="mt-3 text-xs text-slate-500 text-center">
              Currently active: <span className="font-bold text-slate-800">Route {active}</span>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
