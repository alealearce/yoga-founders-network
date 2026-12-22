import type { Metadata } from "next";
import { SITE } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: `Terms of Use for ${SITE.name}. Please read these terms carefully before using our services.`,
  alternates: { canonical: `${SITE.url}/terms` },
};

const LAST_UPDATED = "December 21, 2026";

export default function TermsPage() {
  return (
    <div className="bg-bg min-h-screen">
      {/* Header */}
      <section className="pt-32 pb-12 bg-bg">
        <div className="max-w-3xl mx-auto px-6 lg:px-8">
          <p className="font-sans text-xs font-bold tracking-widest text-primary uppercase mb-4">
            Legal
          </p>
          <h1 className="font-serif text-display-sm text-on-surface mb-3">
            Terms of Use
          </h1>
          <p className="font-sans text-sm text-on-surface-variant">
            Last updated: {LAST_UPDATED}
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="pb-24">
        <div className="max-w-3xl mx-auto px-6 lg:px-8">
          <div className="bg-surface-card rounded-2xl p-8 lg:p-12 space-y-10 font-sans text-sm text-on-surface-variant leading-relaxed">

            <LegalSection title="1. Who we are">
              <p>
                Yoga Founders Network ({SITE.url}) is operated by 1428093 B.C. LTD., a British Columbia company. By using the site you agree to these terms. We may change them; the date above shows the current version.
              </p>
            </LegalSection>

            <LegalSection title="2. What the site is">
              <p>
                A free directory of yoga studios, teachers, schools, retreats, products and workshops, and a journal. We may change or stop any part of it at any time.
              </p>
            </LegalSection>

            <LegalSection title="3. Listing requests">
              <p>
                When you ask to be listed, you confirm the details are accurate, you have the right to submit them, and they do not break any law or anyone else&apos;s rights. You let us publish and share what you send for the directory. We add listings by hand and may decline, edit or remove any of them.
              </p>
            </LegalSection>

            <LegalSection title="4. Corrections and removal">
              <p>
                To correct or remove a listing, email <a href={`mailto:${SITE.email}`} className="text-primary hover:underline">{SITE.email}</a>.
              </p>
            </LegalSection>

            <LegalSection title="5. Fair use">
              <p>
                Do not use the site for anything unlawful, try to break into it, send spam through the form, or copy it in bulk with automated tools without permission.
              </p>
            </LegalSection>

            <LegalSection title="6. Content">
              <p>
                The Yoga Founders Network name, logo and writing belong to us. Listed businesses keep the rights to their own material.
              </p>
            </LegalSection>

            <LegalSection title="7. No warranty">
              <p>
                The site is provided as is. We do not guarantee that listing details are accurate or current. Check with a business before relying on them.
              </p>
            </LegalSection>

            <LegalSection title="8. Limit of liability">
              <p>
                To the extent the law allows, we are not liable for indirect or consequential damages from using the site.
              </p>
            </LegalSection>

            <LegalSection title="9. Disputes">
              <p>
                Applicable law governs these terms. We try to settle disputes by talking first; if that fails, by binding arbitration.
              </p>
            </LegalSection>

            <LegalSection title="10. Contact">
              <p>
                <a href={`mailto:${SITE.email}`} className="text-primary hover:underline">{SITE.email}</a>
              </p>
            </LegalSection>

          </div>
        </div>
      </section>
    </div>
  );
}

function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-serif text-lg text-on-surface mb-4">
        {title}
      </h2>
      <div className="space-y-3">
        {children}
      </div>
    </div>
  );
}
