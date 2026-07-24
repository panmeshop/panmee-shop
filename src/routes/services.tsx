import { createFileRoute, Link } from "@tanstack/react-router";

const TITLE = "PAN Finder, Lost PAN Recovery & Aadhaar to PAN Services | Panme Shop";
const DESC =
  "Free online Aadhaar to PAN finder, lost PAN card recovery, NSDL PAN services, CSC & cyber cafe solutions. Mera aadhar kho gaya? Instantly find your PAN by Aadhaar number at Panme Shop.";
const URL = "https://panme.shop/services";
const OG_IMAGE = "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/0e56e629-5d62-460b-a507-ccc159e764ce/id-preview-51c66429--8d64e235-3585-4cc6-9351-c0da356183ff.lovable.app-1781417888882.png";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      {
        name: "keywords",
        content:
          "pan finder, lost pan find, aadhar to pan finder, aadhaar to pan, mera aadhar kho gaya, free aadhar to pan finder, nsdl pan finder, pan card search by aadhaar, pan number search, online pan services, csc services, cyber cafe services, pan card recovery, forgot pan number",
      },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESC },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Aadhaar to PAN Finder",
          provider: {
            "@type": "Organization",
            name: "Panme Shop",
            url: "https://panme.shop",
          },
          areaServed: { "@type": "Country", name: "India" },
          description: DESC,
          offers: {
            "@type": "Offer",
            priceCurrency: "INR",
            price: "0",
            description: "Instant Aadhaar to PAN lookup",
          },
        }),
      },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <div className="min-h-screen bg-[#eaf3ee]">
      <div className="max-w-3xl mx-auto p-4 sm:p-6 md:p-10 space-y-6">
        <header>
          <Link to="/" className="text-sm text-[#104e3d] hover:underline">← Home</Link>
          <h1 className="text-3xl md:text-4xl font-extrabold text-[#104e3d] mt-3">
            Online PAN, Aadhaar & CSC Services
          </h1>
          <p className="text-sm text-gray-700 mt-2 leading-relaxed">
            Panme Shop provides fast, reliable online services for PAN card recovery, Aadhaar to PAN lookup, and CSC / cyber cafe operators across India. Get your PAN number instantly from your Aadhaar — no paperwork, no waiting.
          </p>
        </header>

        <section className="bg-white rounded-xl shadow-sm border p-5 md:p-6">
          <h2 className="font-bold text-[#104e3d] text-lg mb-2">PAN Finder — Aadhaar to PAN</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            Enter your 12-digit Aadhaar number and instantly find your linked PAN. Our PAN finder searches official NSDL / UTIITSL records and returns your PAN number in seconds. Ideal if you have forgotten your PAN number, misplaced your PAN card, or need to verify PAN-Aadhaar linking status before ITR filing.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-sm border p-5 md:p-6">
          <h2 className="font-bold text-[#104e3d] text-lg mb-2">Lost PAN Card Recovery — Mera Aadhar Kho Gaya</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            Lost your PAN card? Aadhaar khoya hua hai ya PAN card kho gaya? No problem. Using just your Aadhaar number, Panme Shop helps you find your existing PAN number, download e-PAN from NSDL, and re-print a physical PAN card. Quick recovery for taxpayers, students, and small business owners.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-sm border p-5 md:p-6">
          <h2 className="font-bold text-[#104e3d] text-lg mb-2">NSDL PAN Services — Free Aadhaar to PAN Lookup</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            Panme Shop integrates with NSDL / Protean PAN services so you can request e-PAN, update your mobile number, correct name or date of birth on PAN, and download PAN card copies. Free Aadhaar-to-PAN lookup with instant results and secure handling of your identity data.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-sm border p-5 md:p-6">
          <h2 className="font-bold text-[#104e3d] text-lg mb-2">CSC & Cyber Cafe Operator Services</h2>
          <p className="text-sm text-gray-700 leading-relaxed">
            Running a CSC center or cyber cafe? Panme Shop offers a bulk-friendly wallet, per-search pricing, and a fast PAN finder API for high-volume operators. Help customers find lost PAN, apply for new PAN cards, and get e-PAN downloads — all from a single dashboard.
          </p>
        </section>

        <section className="bg-white rounded-xl shadow-sm border p-5 md:p-6">
          <h2 className="font-bold text-[#104e3d] text-lg mb-2">Frequently Asked Questions</h2>
          <div className="text-sm text-gray-700 space-y-3 leading-relaxed">
            <div>
              <strong>Mera aadhar kho gaya, PAN kaise nikale?</strong>
              <p>Panme Shop ke PAN Finder tool par apna 12-digit Aadhaar number daaliye. Aapka linked PAN number turant screen par dikh jayega.</p>
            </div>
            <div>
              <strong>Kya Aadhaar to PAN finder free hai?</strong>
              <p>New users ko free trial milta hai. Uske baad har PAN search par sirf a small wallet charge lagta hai — NSDL/UTIITSL API cost cover karne ke liye.</p>
            </div>
            <div>
              <strong>Is this NSDL PAN finder official?</strong>
              <p>Panme Shop is an authorized service provider that queries official PAN records through NSDL / Protean partner APIs. Results are pulled live from official sources.</p>
            </div>
            <div>
              <strong>How fast is the PAN lookup?</strong>
              <p>Most Aadhaar-to-PAN searches complete in under 10 seconds. If no PAN is found, the wallet charge is instantly refunded.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
