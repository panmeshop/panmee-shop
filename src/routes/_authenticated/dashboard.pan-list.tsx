import { createFileRoute } from "@tanstack/react-router";
import { Clock } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/pan-list")({
  component: PanList,
});

function PanList() {
  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">PAN List</h1>
      <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center">
        <div className="w-16 h-16 rounded-full bg-[#d6ece4] flex items-center justify-center mx-auto mb-4">
          <Clock className="w-8 h-8" style={{ color: "#0f5d4a" }} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 mb-1">Coming Soon</h2>
        <p className="text-slate-500">This section is under development.</p>
      </div>
    </div>
  );
}
