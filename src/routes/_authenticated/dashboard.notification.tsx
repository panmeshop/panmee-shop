import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  adminCheck,
  adminGetNotification,
  adminSetNotificationEnabled,
  adminSetNotificationBanner,
} from "@/lib/admin.functions";
import { swalSuccess } from "@/lib/swal";
import Swal from "sweetalert2";
import { Save, Power, PowerOff, Trash2, Bell } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/notification")({
  component: NotificationAdminPage,
});

const MAX_LEN = 2000;

function NotificationAdminPage() {
  const checkFn = useServerFn(adminCheck);
  const getFn = useServerFn(adminGetNotification);
  const setEnabledFn = useServerFn(adminSetNotificationEnabled);
  const setBannerFn = useServerFn(adminSetNotificationBanner);

  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [enabled, setEnabled] = useState(false);
  const [saved, setSaved] = useState("");
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingText, setSavingText] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await checkFn();
        setAllowed(r.isAdmin);
        if (r.isAdmin) {
          const n = await getFn();
          setEnabled(n.enabled);
          // If old base64 image was stored, ignore for editing (show empty)
          const val = typeof n.banner === "string" && !n.banner.startsWith("data:") ? n.banner : "";
          setSaved(val);
          setText(val);
        }
      } catch {
        setAllowed(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = async () => {
    setSaving(true);
    try {
      const r = await setEnabledFn({ data: { enabled: !enabled } });
      setEnabled(r.enabled);
      await swalSuccess(r.enabled ? "Notification enabled" : "Notification disabled");
    } catch (e: any) {
      Swal.fire({ icon: "error", title: "Failed", text: e?.message || "Error" });
    } finally {
      setSaving(false);
    }
  };

  const saveText = async () => {
    const val = text.trim();
    if (!val) {
      Swal.fire({ icon: "error", title: "Empty", text: "Kuch text likho pehle." });
      return;
    }
    setSavingText(true);
    try {
      await setBannerFn({ data: { banner: val } });
      setSaved(val);
      await swalSuccess("Notification saved");
    } catch (err: any) {
      Swal.fire({ icon: "error", title: "Save failed", text: err?.message || "Error" });
    } finally {
      setSavingText(false);
    }
  };

  const deleteText = async () => {
    const r = await Swal.fire({
      icon: "warning",
      title: "Delete notification?",
      text: "Ye text permanently database se delete ho jayega.",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });
    if (!r.isConfirmed) return;
    setDeleting(true);
    try {
      await setBannerFn({ data: { banner: "" } });
      setSaved("");
      setText("");
      await swalSuccess("Notification deleted");
    } catch (err: any) {
      Swal.fire({ icon: "error", title: "Delete failed", text: err?.message || "Error" });
    } finally {
      setDeleting(false);
    }
  };

  if (allowed !== true) {
    return (
      <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
        <div className="h-7 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="h-64 bg-gray-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-[#104e3d]">Notification</h1>
        <p className="text-sm text-gray-600">Users ko dashboard par popup dikhega jab enabled hoga.</p>
      </div>

      <section className="bg-white rounded-xl shadow-sm border p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-xs text-gray-500">Status</div>
            <div className={`text-lg font-bold ${enabled ? "text-emerald-600" : "text-gray-500"}`}>
              {enabled ? "Enabled" : "Disabled"}
            </div>
          </div>
          <button
            onClick={toggle}
            disabled={saving}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-white cursor-pointer transition-colors disabled:opacity-60 ${
              enabled ? "bg-gray-600 hover:bg-gray-700" : "bg-[#104e3d] hover:bg-[#0d3f31]"
            }`}
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : enabled ? (
              <PowerOff className="w-4 h-4" />
            ) : (
              <Power className="w-4 h-4" />
            )}
            {saving ? "Saving…" : enabled ? "Disable" : "Enable"}
          </button>
        </div>

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Notification text
            </label>
            <span className={`text-xs ${text.length > MAX_LEN ? "text-red-600" : "text-gray-400"}`}>
              {text.length}/{MAX_LEN}
            </span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
            rows={6}
            placeholder="Yaha apna notification message likho... (multi-line supported)"
            className="w-full rounded-lg border border-gray-300 bg-gray-50 focus:bg-white focus:border-[#104e3d] focus:ring-2 focus:ring-[#104e3d]/20 outline-none p-3 text-sm resize-y font-medium text-gray-800 leading-relaxed transition-colors"
          />

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={saveText}
              disabled={savingText || text.trim() === saved.trim()}
              className="inline-flex items-center gap-2 bg-[#104e3d] text-white px-5 py-2.5 rounded-lg font-semibold cursor-pointer hover:bg-[#0d3f31] transition-colors disabled:opacity-60"
            >
              {savingText ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {savingText ? "Saving…" : saved ? "Update" : "Save"}
            </button>
            {saved && (
              <button
                onClick={deleteText}
                disabled={deleting}
                aria-label="Delete notification permanently"
                title="Delete notification permanently"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-red-600 text-white cursor-pointer hover:bg-red-700 transition-colors disabled:opacity-60"
              >
                {deleting ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
            Live preview
          </div>
          <div className="rounded-2xl overflow-hidden border shadow-sm bg-white">
            <div className="bg-gradient-to-r from-[#104e3d] to-[#1a7a5e] px-5 py-3 flex items-center gap-2 text-white">
              <Bell className="w-5 h-5" />
              <span className="font-bold text-base">Notification</span>
            </div>
            <div className="p-5 min-h-24 bg-gradient-to-b from-white to-emerald-50/40">
              {text.trim() ? (
                <p className="text-gray-800 text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                  {text}
                </p>
              ) : (
                <p className="text-sm text-gray-400 italic">Preview will appear here…</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
