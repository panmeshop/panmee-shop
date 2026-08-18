import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getSupportNumber } from "@/lib/notification.functions";

export const Route = createFileRoute("/_authenticated/dashboard/support")({
  component: SupportPage,
});

const BRAND = "#0f5d4a";
const SOFT = "#d6ece4";


function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.13 1.558 5.931L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.13-.31-1.08-.66.02-.18.27-.36.74-.55 2.91-1.27 4.85-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .33z" />
    </svg>
  );
}

function SupportPage() {
  const getNumberFn = useServerFn(getSupportNumber);
  const [number, setNumber] = useState("+919394723921");

  useEffect(() => {
    let alive = true;
    const load = () => {
      getNumberFn()
        .then((r) => {
          if (alive && r?.number) setNumber(r.number);
        })
        .catch(() => {});
    };
    load();

    const channel = supabase
      .channel("support-number-settings")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_settings" },
        () => load(),
      )
      .subscribe();

    const poll = setInterval(load, 20000);

    return () => {
      alive = false;
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (

    <div className="p-4 sm:p-6 md:p-8">
      <div className="max-w-md sm:max-w-lg mx-auto">
        <h1
          className="text-xl sm:text-2xl md:text-3xl font-extrabold mb-2"
          style={{ color: BRAND }}
        >
          Support
        </h1>
        <p className="text-sm text-slate-500 mb-5">
          Need help? Reach out to us through the options below.
        </p>

        <div className="rounded-2xl border border-[#d6ece4] bg-gradient-to-br from-white to-[#f4faf7] p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <div
              className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl mb-3 sm:mb-4 transition-transform duration-300 hover:scale-110"
              style={{ background: `${BRAND}15`, color: BRAND }}
            >
              <TelegramIcon className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">Join our telegram</h3>
            <p className="text-sm text-slate-500 mb-5 sm:mb-6 leading-relaxed">
              Get instant updates, offers, and direct support from our official channel.
            </p>

            <a
              href="https://t.me/panmeshop"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-full py-2.5 sm:py-3 px-6 rounded-xl font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
              style={{ background: BRAND }}
            >
              Join
            </a>

            <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1.5 text-[10px] font-medium text-slate-400 uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Official Channel
            </div>
          </div>

          <div className="h-px bg-[#d6ece4] my-4 sm:my-5" />

          <div className="flex flex-col items-center text-center">
            <div
              className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl mb-3 sm:mb-4 transition-transform duration-300 hover:scale-110"
              style={{ background: `${BRAND}15`, color: BRAND }}
            >
              <WhatsAppIcon className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">WhatsApp only</h3>
            <p className="text-sm text-slate-500 mb-5 sm:mb-6 leading-relaxed">
              Available during business hours.
            </p>

            <a
              href={`https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent("Hi Panme Shop Team, I need support regarding my account")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-full py-2.5 sm:py-3 px-6 rounded-xl font-semibold text-white transition-all duration-200 hover:opacity-90 active:scale-[0.98]"
              style={{ background: BRAND }}
            >
              <WhatsAppIcon className="w-4 h-4 mr-2" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
