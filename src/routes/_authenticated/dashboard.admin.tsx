import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  adminCheck,
  adminListUsers,
  adminAdjustWallet,
  adminGetPanCharge,
  adminSetPanCharge,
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

  const [allowed, setAllowed] = useState<null | boolean>(null);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [charge, setCharge] = useState<number>(100);
  const [chargeInput, setChargeInput] = useState<string>("100");
  const [savingCharge, setSavingCharge] = useState(false);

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
          const c = await getChargeFn();
          setCharge(c.amount);
          setChargeInput(String(c.amount));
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

  if (allowed === null) {
    return <div className="p-8 text-[#104e3d]">Loading…</div>;
  }
  if (!allowed) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-6 max-w-lg">
          <h2 className="font-bold text-lg mb-1">Access Denied</h2>
          <p>Sirf admin users yeh page access kar sakte hain.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8 max-w-6xl">
      <div>
        <h1 className="text-2xl font-extrabold text-[#104e3d]">Admin Panel</h1>
        <p className="text-sm text-gray-600">Wallets adjust karo aur PAN charge manage karo.</p>
      </div>

      {/* PAN charge */}
      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="font-bold text-[#104e3d] mb-3">PAN Finder Charge</h2>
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
        <p className="text-xs text-gray-500 mt-2">Next search se naya charge apply hoga.</p>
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
                <tr>
                  <td colSpan={5} className="py-10">
                    <div className="flex items-center justify-center gap-3 text-[#104e3d]">
                      <span className="w-6 h-6 border-2 border-[#104e3d]/20 border-t-[#104e3d] rounded-full animate-spin" />
                      <span className="font-medium">Loading users…</span>
                    </div>
                  </td>
                </tr>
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
              className="bg-[#104e3d] text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Search
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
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
                <tr><td colSpan={5} className="py-6 text-center text-gray-500">Loading…</td></tr>
              )}
              {!loading && users.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-gray-500">No users</td></tr>
              )}
              {users.map((u) => (
                <tr key={u.user_id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-2">{u.full_name || "—"}</td>
                  <td className="py-2 px-2">{u.email}</td>
                  <td className="py-2 px-2">{u.phone || "—"}</td>
                  <td className="py-2 px-2 text-right font-semibold">₹{Number(u.balance).toFixed(2)}</td>
                  <td className="py-2 px-2 text-right">
                    <button
                      onClick={() => onAdjust(u)}
                      className="bg-[#104e3d] text-white px-3 py-1.5 rounded-md text-xs font-semibold"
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
