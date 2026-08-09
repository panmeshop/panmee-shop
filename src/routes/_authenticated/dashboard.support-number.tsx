import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminCheck, adminGetSupportNumber, adminSetSupportNumber } from "@/lib/admin.functions";
import { swalSuccess } from "@/lib/swal";
import Swal from "sweetalert2";
import { Save, Phone } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/support-number")({
  component: SupportNumberAdminPage,
});

function SupportNumberAdminPage() {
  const checkFn = useServerFn(adminCheck);
  const getFn = useServerFn(adminGetSupportNumber);
  const setFn = useServerFn(adminSetSupportNumber);

  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [saved, setSaved] = useState("");
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await checkFn();
        setAllowed(r.isAdmin);
        if (r.isAdmin) {
          const n = await getFn();
          setSaved(n.number);
          setValue(n.number);
        }
      } catch {
        setAllowed(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    const n = value.trim().replace(/[\s-]/g, "");
    if (!/^\+?\d{10,15}$/.test(n)) {
      Swal.fire({ icon: "error", title: "Invalid number", text: "Sahi number daalein, e.g. +919394723921" });
      return;
    }
    setSaving(true);
    try {
      const r = await setFn({ data: { number: n } });
      setSaved(r.number);
      setValue(r.number);
      await swalSuccess("Support number updated");
    } catch (err: any) {
      Swal.fire({ icon: "error", title: "Save failed", text: err?.message || "Error" });
    } finally {
      setSaving(false);
    }
  };

  if (allowed !== true) {
    return (
      <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
        <div className="h-7 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="h-40 bg-gray-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-[#104e3d]">Support Number</h1>
        <p className="text-sm text-gray-600">Support page ka WhatsApp number real time update ho jayega.</p>
      </div>

      <section className="bg-white rounded-xl shadow-sm border p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#104e3d]/10 text-[#104e3d]">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-gray-500">Current number</div>
            <div className="text-lg font-bold text-gray-900">{saved || "-"}</div>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide block">
            New support number
          </label>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value.slice(0, 20))}
            placeholder="+919394723921"
            inputMode="tel"
            className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-[#104e3d]"
          />
          <button
            onClick={save}
            disabled={saving || value.trim() === saved}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-white bg-[#104e3d] hover:bg-[#0d3f31] cursor-pointer transition-colors disabled:opacity-60"
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </section>
    </div>
  );
}
