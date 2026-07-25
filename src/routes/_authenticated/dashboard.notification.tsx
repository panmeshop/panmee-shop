import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  adminCheck,
  adminGetNotification,
  adminSetNotificationEnabled,
  adminSetNotificationBanner,
} from "@/lib/admin.functions";
import { swalSuccess } from "@/lib/swal";
import Swal from "sweetalert2";
import { Upload, Power, PowerOff, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/notification")({
  component: NotificationAdminPage,
});

function NotificationAdminPage() {
  const checkFn = useServerFn(adminCheck);
  const getFn = useServerFn(adminGetNotification);
  const setEnabledFn = useServerFn(adminSetNotificationEnabled);
  const setBannerFn = useServerFn(adminSetNotificationBanner);

  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [enabled, setEnabled] = useState(false);
  const [banner, setBanner] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await checkFn();
        setAllowed(r.isAdmin);
        if (r.isAdmin) {
          const n = await getFn();
          setEnabled(n.enabled);
          setBanner(n.banner);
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

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      Swal.fire({ icon: "error", title: "Invalid", text: "Only image file allowed" });
      return;
    }
    if (f.size > 1500000) {
      Swal.fire({ icon: "error", title: "Too big", text: "Max 1.5 MB image use karo" });
      return;
    }
    setUploading(true);
    try {
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("read_failed"));
        reader.readAsDataURL(f);
      });
      await setBannerFn({ data: { banner: dataUrl } });
      setBanner(dataUrl);
      await swalSuccess("Banner updated");
    } catch (err: any) {
      Swal.fire({ icon: "error", title: "Upload failed", text: err?.message || "Error" });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const deleteBanner = async () => {
    const r = await Swal.fire({
      icon: "warning",
      title: "Delete banner?",
      text: "Ye banner permanently database se delete ho jayega.",
      showCancelButton: true,
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });
    if (!r.isConfirmed) return;
    setDeleting(true);
    try {
      await setBannerFn({ data: { banner: "" } });
      setBanner("");
      await swalSuccess("Banner deleted");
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
        <h1 className="text-2xl font-extrabold text-[#104e3d]">Notification Banner</h1>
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

        <div className="border-t pt-4">
          <div className="text-xs text-gray-500 mb-2">Current banner</div>
          <div className="rounded-lg border bg-gray-50 min-h-40 flex items-center justify-center p-3 overflow-hidden">
            {banner ? (
              <img src={banner} alt="banner" className="max-h-64 w-auto object-contain rounded" />
            ) : (
              <div className="text-sm text-gray-400">No banner uploaded yet</div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={onFile}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 bg-[#104e3d] text-white px-5 py-2.5 rounded-lg font-semibold cursor-pointer hover:bg-[#0d3f31] transition-colors disabled:opacity-60"
          >
            {uploading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            {uploading ? "Uploading…" : banner ? "Replace banner" : "Upload banner"}
          </button>
          {banner && (
            <button
              onClick={deleteBanner}
              disabled={deleting}
              aria-label="Delete banner permanently"
              title="Delete banner permanently"
              className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-red-600 text-white cursor-pointer hover:bg-red-700 transition-colors disabled:opacity-60"
            >
              {deleting ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>
          )}
          <span className="text-xs text-gray-500">Max 1.5 MB · PNG / JPG</span>
        </div>
      </section>
    </div>
  );
}
