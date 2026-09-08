import { createFileRoute, Link } from "@tanstack/react-router";
import panLogo from "@/assets/pan-logo.asset.json";

const TITLE = "PANME SHOP — ITR Filing, GST, Photo Making & CSC Support";
const DESC =
  "PANME SHOP (CASH MAX SOLUTIONS) is a private digital service centre helping local shop owners, retailers and CSC operators with income tax return filing, GST registration and returns, photo making and everyday cyber cafe paperwork.";
const URL = "https://panme.in/";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "robots", content: "index, follow, noai, noimageai" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfessionalService",
          name: "PANME SHOP",
          legalName: "CASH MAX SOLUTIONS",
          url: "https://panme.in",
          description: DESC,
          telephone: "+91-8472028929",
          email: "contact@panme.in",
          areaServed: { "@type": "Country", name: "India" },
          knowsAbout: [
            "Income Tax Return filing assistance",
            "GST registration and return filing assistance",
            "Passport size photo making and printing",
            "CSC and cyber cafe paperwork support",
          ],
        }),
      },
    ],
  }),
  component: HomePage,
});

const BRAND = "#0f5d4a";

const SERVICES = [
  {
    title: "Income Tax Return (ITR) Filing",
    body: "We help salaried people, small shop owners and retailers prepare and file their yearly income tax return, with a computation sheet and acknowledgement copy for their records.",
  },
  {
    title: "GST Registration & Returns",
    body: "New GST registration for shops and small businesses, plus monthly and quarterly return filing, amendments and cancellation paperwork support.",
  },
  {
    title: "Photo Making & Printing",
    body: "Passport-size and form-size photo making, background correction, signature scanning and resizing as required by common application forms.",
  },
  {
    title: "CSC & Cyber Cafe Support",
    body: "Everyday counter work for local customers: online form filling, typing, document scanning, printing and general cyber cafe assistance.",
  },
];

function HomePage() {
  return (
    <div className="min-h-screen bg-[#eaf3ee] text-slate-800">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={panLogo.url} alt="PANME SHOP logo" className="w-9 h-9 rounded-full object-cover" />
            <div className="min-w-0">
              <div className="font-extrabold leading-tight truncate" style={{ color: BRAND }}>PANME SHOP</div>
              <div className="text-[11px] text-slate-500 truncate">by CASH MAX SOLUTIONS</div>
            </div>
          </div>
          <nav className="flex items-center gap-2 shrink-0">
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center rounded-md border px-3 py-2 text-sm font-semibold"
              style={{ borderColor: BRAND, color: BRAND }}
            >
              Login
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center rounded-md px-3 py-2 text-sm font-semibold text-white"
              style={{ backgroundColor: BRAND }}
            >
              Create Account
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-8">
        {/* Hero */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 md:p-10">
          <h1 className="text-3xl md:text-4xl font-extrabold leading-tight" style={{ color: BRAND }}>
            Paperwork help for local shops, retailers and CSC operators
          </h1>
          <p className="mt-4 text-sm md:text-base leading-relaxed text-slate-700">
            PANME SHOP is a small private digital service centre run by CASH MAX SOLUTIONS. We assist
            local shop owners, retailers, cyber cafe and CSC operators with income tax return filing,
            GST work, photo making and day-to-day online form work. Everything is done with the
            customer's own documents and consent.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/auth"
              className="inline-flex items-center rounded-md px-5 py-3 text-sm font-bold text-white"
              style={{ backgroundColor: BRAND }}
            >
              Create Account
            </Link>
            <Link
              to="/auth"
              className="inline-flex items-center rounded-md border px-5 py-3 text-sm font-bold"
              style={{ borderColor: BRAND, color: BRAND }}
            >
              Login
            </Link>
          </div>
          <p className="mt-6 text-xs leading-relaxed text-slate-600 bg-[#f6faf7] border rounded-lg p-3">
            <strong>Important:</strong> PANME SHOP is a private business. We are not a government
            department, agency or authorised representative of any government body, and we do not
            issue any government document or certificate. We only provide paid assistance with
            filing and typing work that customers ask us to do on their behalf.
          </p>
        </section>

        {/* Services */}
        <section>
          <h2 className="text-2xl font-extrabold mb-4" style={{ color: BRAND }}>What we do</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {SERVICES.map((s) => (
              <article key={s.title} className="bg-white rounded-xl border shadow-sm p-5">
                <h3 className="font-bold text-base" style={{ color: BRAND }}>{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{s.body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
          <h2 className="text-2xl font-extrabold mb-4" style={{ color: BRAND }}>How it works</h2>
          <ol className="space-y-3 text-sm text-slate-700 leading-relaxed list-decimal pl-5">
            <li>Create a free customer account with your name, email and WhatsApp number.</li>
            <li>Tell us which work you need — ITR, GST, photo making or general form work.</li>
            <li>We confirm the service charge with you before starting anything.</li>
            <li>Work is completed and the receipt / acknowledgement is shared with you.</li>
          </ol>
        </section>

        {/* Contact */}
        <section className="bg-white rounded-2xl border shadow-sm p-6 md:p-8">
          <h2 className="text-2xl font-extrabold mb-4" style={{ color: BRAND }}>Contact us</h2>
          <ul className="text-sm text-slate-700 space-y-2">
            <li>
              Phone / WhatsApp:{" "}
              <a href="tel:+918472028929" className="font-semibold" style={{ color: BRAND }}>+91 84720 28929</a>
            </li>
            <li>
              Email:{" "}
              <a href="mailto:contact@panme.in" className="font-semibold" style={{ color: BRAND }}>contact@panme.in</a>
            </li>
            <li>Business name: CASH MAX SOLUTIONS (PANME SHOP)</li>
            <li>Working hours: Monday to Saturday, 10:00 AM – 7:00 PM IST</li>
          </ul>
        </section>
      </main>

      <footer className="bg-white border-t mt-4">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 text-xs text-slate-600 space-y-3">
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <Link to="/services" className="hover:underline font-semibold" style={{ color: BRAND }}>Services</Link>
            <Link to="/privacy" className="hover:underline font-semibold" style={{ color: BRAND }}>Privacy Policy</Link>
            <Link to="/terms" className="hover:underline font-semibold" style={{ color: BRAND }}>Terms &amp; Conditions</Link>
            <Link to="/refund" className="hover:underline font-semibold" style={{ color: BRAND }}>Refund Policy</Link>
            <Link to="/trust" className="hover:underline font-semibold" style={{ color: BRAND }}>Trust &amp; Security</Link>
          </div>
          <p>
            © {new Date().getFullYear()} CASH MAX SOLUTIONS (PANME SHOP). A private service provider.
            Not affiliated with, endorsed by, or acting on behalf of any government department.
          </p>
        </div>
      </footer>
    </div>
  );
}
