import type { Metadata } from "next";
import { SITE } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `Privacy Policy for ${SITE.name}. What this site collects, which is very little.`,
  alternates: { canonical: `${SITE.url}/privacy` },
};

const LAST_UPDATED = "December 21, 2026";

export default function PrivacyPage() {
  return (
    <div className="bg-bg min-h-screen">
      {/* Header */}
      <section className="pt-32 pb-12 bg-bg">
        <div className="max-w-3xl mx-auto px-6 lg:px-8">
          <p className="font-sans text-xs font-bold tracking-widest text-primary uppercase mb-4">
            Legal
          </p>
          <h1 className="font-serif text-display-sm text-on-surface mb-3">
            Privacy Policy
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
                Yoga Founders Network ({SITE.url}) is operated by 1428093 B.C. LTD., a British Columbia company.
              </p>
            </LegalSection>

            <LegalSection title="2. No accounts">
              <p>
                The site has no accounts, sign-ups, reviews or payments. You can read all of it without giving us anything.
              </p>
            </LegalSection>

            <LegalSection title="3. The listing request form">
              <p>
                When you send the form, what you typed is emailed to us through Resend, an email service. The website does not store it. We keep the email so we can reply, and publish the details you asked us to list. Your email address is not published unless you ask us to show it.
              </p>
            </LegalSection>

            <LegalSection title="4. What a listing shows">
              <p>
                Listings show public business and teacher details: name, location, website, contact details, styles taught and photos. To correct or remove one, email <a href={`mailto:${SITE.email}`} className="text-primary hover:underline">{SITE.email}</a>.
              </p>
            </LegalSection>

            <LegalSection title="5. Visits and location">
              <p>
                Our host, Vercel, keeps technical logs such as IP address and pages requested. We use Google Analytics, which sets cookies, to see which pages are read. Directory pages can sort listings by distance using an approximate location from your IP address, or your precise location if you allow it in your browser. We do not store either.
              </p>
            </LegalSection>

            <LegalSection title="6. Your rights">
              <p>
                You may ask what we hold about you, and ask us to correct or delete it. Email <a href={`mailto:${SITE.email}`} className="text-primary hover:underline">{SITE.email}</a>. We do not sell personal information.
              </p>
            </LegalSection>

            <LegalSection title="7. Changes">
              <p>
                If this policy changes, the new version and its date appear on this page.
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
