import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  adminCheck,
  adminListUsers,
  adminAdjustWallet,
  adminGetPanCharge,
  adminSetPanCharge,
  adminGetMinTopup,
  adminSetMinTopup,
  adminGetReferralReward,
  adminSetReferralReward,
} from "@/lib/admin.functions";
import { swalSuccess } from "@/lib/swal";
import Swal from "sweetalert2";

export const Route = createFileRoute("/_authenticated/dashboard/admin")({
  component: AdminPage,
});

type UserRow = {
  user_id: string;
  email: string;
  phone: string;
  full_name: string;
  balance: number;
  created_at: string;
};

function AdminPage() {
  const checkFn = useServerFn(adminCheck);
  const listFn = useServerFn(adminListUsers);
  const adjustFn = useServerFn(adminAdjustWallet);
  const getChargeFn = useServerFn(adminGetPanCharge);
  const setChargeFn = useServerFn(adminSetPanCharge);
  const getMinTopupFn = useServerFn(adminGetMinTopup);
  const setMinTopupFn = useServerFn(adminSetMinTopup);
  const getRefRewardFn = useServerFn(adminGetReferralReward);
  const setRefRewardFn = useServerFn(adminSetReferralReward);

  const navigate = useNavigate();
  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [charge, setCharge] = useState<number>(100);
  const [chargeInput, setChargeInput] = useState<string>("100");
  const [savingCharge, setSavingCharge] = useState(false);
  const [minTopup, setMinTopup] = useState<number>(1);
  const [minTopupInput, setMinTopupInput] = useState<string>("1");
  const [savingMin, setSavingMin] = useState(false);
  const [refReward, setRefReward] = useState<number>(10);
  const [refRewardInput, setRefRewardInput] = useState<string>("10");
  const [savingRef, setSavingRef] = useState(false);
  const [settingTab, setSettingTab] = useState<"charge" | "minTopup" | "refReward">("charge");

  const load = async () => {
    setLoading(true);
    try {
      const r = await listFn({ data: { search } });
      setUsers(r.users);
    } catch (e: any) {
      Swal.fire({ icon: "error", title: "Error", text: e?.message || "Failed" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const r = await checkFn();
        setAllowed(r.isAdmin);
        if (r.isAdmin) {
          const [c, m, rr] = await Promise.all([getChargeFn(), getMinTopupFn(), getRefRewardFn()]);
          setCharge(c.amount);
          setChargeInput(String(c.amount));
          setMinTopup(m.amount);
          setMinTopupInput(String(m.amount));
          setRefReward(rr.amount);
          setRefRewardInput(String(rr.amount));
          await load();
        }
      } catch {
        setAllowed(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAdjust = async (u: UserRow) => {
    const { value: formValues } = await Swal.fire({
      title: `Adjust wallet — ${u.email}`,
      html: `
        <div style="text-align:left">
          <div>Current balance: <b>₹${Number(u.balance).toFixed(2)}</b></div>
          <br/>
          <select id="adj-type" class="swal2-input" style="width:90%">
            <option value="credit">Credit (Add money)</option>
            <option value="debit">Debit (Deduct money)</option>
          </select>
          <input id="adj-amount" type="number" min="1" step="0.01" placeholder="Amount in ₹" class="swal2-input" />
          <input id="adj-note" type="text" maxlength="200" placeholder="Note (reason)" class="swal2-input" />
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Apply",
      preConfirm: () => {
        const type = (document.getElementById("adj-type") as HTMLSelectElement).value;
        const amount = Number((document.getElementById("adj-amount") as HTMLInputElement).value);
        const note = (document.getElementById("adj-note") as HTMLInputElement).value;
        if (!amount || amount <= 0) {
          Swal.showValidationMessage("Valid amount enter karo");
          return false;
        }
        return { type, amount, note };
      },
    });
    if (!formValues) return;
    try {
      const r = await adjustFn({ data: { userId: u.user_id, ...(formValues as any) } });
      await swalSuccess(`Done! New balance: ₹${r.balance.toFixed(2)}`);
      await load();
    } catch (e: any) {
      Swal.fire({ icon: "error", title: "Failed", text: e?.message || "Error" });
    }
  };

  const onSaveCharge = async () => {
    const amt = Number(chargeInput);
    if (!amt || amt <= 0) {
      Swal.fire({ icon: "error", title: "Invalid", text: "Valid amount enter karo" });
      return;
    }
    setSavingCharge(true);
    try {
      const r = await setChargeFn({ data: { amount: amt } });
      setCharge(r.amount);
      await swalSuccess(`PAN charge updated to ₹${r.amount}`);
    } catch (e: any) {
      Swal.fire({ icon: "error", title: "Failed", text: e?.message || "Error" });
    } finally {
      setSavingCharge(false);
    }
  };

  const onSaveMin = async () => {
    const amt = Number(minTopupInput);
    if (!amt || amt < 1) {
      Swal.fire({ icon: "error", title: "Invalid", text: "Minimum 1 ya usse zyada enter karo" });
      return;
    }
    setSavingMin(true);
    try {
      const r = await setMinTopupFn({ data: { amount: amt } });
      setMinTopup(r.amount);
      await swalSuccess(`Minimum top-up updated to ₹${r.amount}`);
    } catch (e: any) {
      Swal.fire({ icon: "error", title: "Failed", text: e?.message || "Error" });
    } finally {
      setSavingMin(false);
    }
  };

  const onSaveRefReward = async () => {
    const amt = Number(refRewardInput);
    if (!Number.isFinite(amt) || amt < 0) {
      Swal.fire({ icon: "error", title: "Invalid", text: "Valid amount enter karo (0 ya zyada)" });
      return;
    }
    setSavingRef(true);
    try {
      const r = await setRefRewardFn({ data: { amount: amt } });
      setRefReward(r.amount);
      await swalSuccess(`Referral reward updated to ₹${r.amount}`);
    } catch (e: any) {
      Swal.fire({ icon: "error", title: "Failed", text: e?.message || "Error" });
    } finally {
      setSavingRef(false);
    }
  };

  useEffect(() => {
    if (allowed === false) {
      navigate({ to: "/dashboard", replace: true }).catch(() => {});
    }
  }, [allowed, navigate]);

  if (allowed !== true) {
    // Skeleton — non-admins ko bhi same loading dikhega, fir silently /dashboard pe redirect
    return (
      <div className="p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
        <div className="h-7 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-gray-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-[#104e3d]">Admin Panel</h1>
        <p className="text-sm text-gray-600">Wallets adjust karo aur PAN charge manage karo.</p>
      </div>

      {/* Settings — single section with tab toggle */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        {/* Tab buttons */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setSettingTab("charge")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              settingTab === "charge"
                ? "bg-[#104e3d] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            PAN Finder Charge
          </button>
          <button
            onClick={() => setSettingTab("minTopup")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              settingTab === "minTopup"
                ? "bg-[#104e3d] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Minimum Add Money Amount
          </button>
          <button
            onClick={() => setSettingTab("refReward")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
              settingTab === "refReward"
                ? "bg-[#104e3d] text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Referral Reward
          </button>
        </div>

        {settingTab === "charge" && (
          <div className="flex items-end gap-3 flex-wrap">
            <div>
              <div className="text-xs text-gray-500">Current</div>
              <div className="text-2xl font-bold">₹{charge.toFixed(2)}</div>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-gray-500">New amount (₹)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={chargeInput}
                onChange={(e) => setChargeInput(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#104e3d]"
              />
            </div>
            <button
              onClick={onSaveCharge}
              disabled={savingCharge}
              className="bg-[#104e3d] text-white px-5 py-2 rounded-lg font-semibold disabled:opacity-60 cursor-pointer hover:bg-[#0d3f31] transition-colors"
            >
              {savingCharge ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </span>
              ) : "Save"}
            </button>
          </div>
        )}

        {settingTab === "minTopup" && (
          <div className="flex items-end gap-3 flex-wrap">
            <div>
              <div className="text-xs text-gray-500">Current</div>
              <div className="text-2xl font-bold">₹{minTopup.toFixed(2)}</div>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-gray-500">New minimum (₹)</label>
              <input
                type="number"
                min={1}
                step="1"
                value={minTopupInput}
                onChange={(e) => setMinTopupInput(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#104e3d]"
              />
            </div>
            <button
              onClick={onSaveMin}
              disabled={savingMin}
              className="bg-[#104e3d] text-white px-5 py-2 rounded-lg font-semibold disabled:opacity-60 cursor-pointer hover:bg-[#0d3f31] transition-colors"
            >
              {savingMin ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </span>
              ) : "Save"}
            </button>
          </div>
        )}

        {settingTab === "refReward" && (
          <div className="flex items-end gap-3 flex-wrap">
            <div>
              <div className="text-xs text-gray-500">Current</div>
              <div className="text-2xl font-bold">₹{refReward.toFixed(2)}</div>
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs text-gray-500">New reward (₹)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={refRewardInput}
                onChange={(e) => setRefRewardInput(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#104e3d]"
              />
            </div>
            <button
              onClick={onSaveRefReward}
              disabled={savingRef}
              className="bg-[#104e3d] text-white px-5 py-2 rounded-lg font-semibold disabled:opacity-60 cursor-pointer hover:bg-[#0d3f31] transition-colors"
            >
              {savingRef ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving…
                </span>
              ) : "Save"}
            </button>
          </div>
        )}

        <p className="text-xs text-gray-500 mt-2">
          {settingTab === "charge"
            ? "Next search se naya charge apply hoga."
            : settingTab === "minTopup"
            ? "Users ko wallet me isse kam amount add karne ki ijaazat nahi hogi. Change real-time apply hoga."
            : "Referrer ko ye amount tab milega jab refer kiya hua naya user apna pehla successful PAN search complete karega. Set 0 to disable rewards."}
        </p>
      </section>


      {/* Users */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
          <h2 className="font-bold text-[#104e3d]">Users & Wallets</h2>
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              placeholder="Search name / email / phone"
              className="border rounded-lg px-3 py-2 text-sm w-72"
            />
            <button
              onClick={load}
              disabled={loading}
              className="bg-[#104e3d] text-white px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer hover:bg-[#0d3f31] transition-colors disabled:opacity-60"
            >
              {loading ? "Searching…" : "Search"}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[60vh] overflow-y-auto rounded-lg border border-gray-100 scroll-smooth">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white z-10">
              <tr className="text-left text-gray-600 border-b">
                <th className="py-2 px-2">Name</th>
                <th className="py-2 px-2">Email</th>
                <th className="py-2 px-2">Phone</th>
                <th className="py-2 px-2 text-right">Balance</th>
                <th className="py-2 px-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`sk-${i}`} className="border-b">
                    <td className="py-3 px-2"><div className="h-4 w-24 rounded bg-gray-200 animate-pulse" /></td>
                    <td className="py-3 px-2"><div className="h-4 w-48 rounded bg-gray-200 animate-pulse" /></td>
                    <td className="py-3 px-2"><div className="h-4 w-28 rounded bg-gray-200 animate-pulse" /></td>
                    <td className="py-3 px-2 text-right"><div className="h-4 w-16 rounded bg-gray-200 animate-pulse ml-auto" /></td>
                    <td className="py-3 px-2 text-right"><div className="h-7 w-16 rounded bg-gray-200 animate-pulse ml-auto" /></td>
                  </tr>
                ))
              )}

              {!loading && users.length === 0 && (
                <tr><td colSpan={5} className="py-10 text-center text-gray-500">No users</td></tr>
              )}
              {!loading && users.map((u) => (
                <tr key={u.user_id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-2">{u.full_name || "—"}</td>
                  <td className="py-2 px-2">{u.email}</td>
                  <td className="py-2 px-2">{u.phone || "—"}</td>
                  <td className="py-2 px-2 text-right font-semibold">₹{Number(u.balance).toFixed(2)}</td>
                  <td className="py-2 px-2 text-right">
                    <button
                      onClick={() => onAdjust(u)}
                      className="bg-[#104e3d] text-white px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer hover:bg-[#0d3f31] transition-colors"
                    >
                      Adjust
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
