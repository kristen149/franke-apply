import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    meta: [
      { title: "Privacy Policy — frankeApply" },
      {
        name: "description",
        content:
          "How frankeApply collects, uses, stores, and deletes your personal data in compliance with the EU GDPR.",
      },
    ],
  }),
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link to="/"><Logo className="h-7 w-auto" /></Link>
          <Link to="/terms" className="text-sm text-muted-foreground hover:text-foreground">
            Terms
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Effective: {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
        </p>

        <div className="prose prose-slate mt-8 max-w-none space-y-6 text-sm leading-relaxed text-foreground/85">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Who we are</h2>
            <p>
              frankeApply ("we", "us") provides a job-application tracking and AI cover-letter
              workspace tailored to the German market. This policy explains how we process
              your personal data in accordance with the EU General Data Protection Regulation
              (GDPR) and the German Federal Data Protection Act (BDSG).
            </p>
            <p className="text-muted-foreground">
              Controller contact: <em>[your company name, address, email — to be filled in]</em>.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. What data we collect</h2>
            <ul className="list-disc space-y-1 pl-6">
              <li><strong>Account data</strong>: email address, full name.</li>
              <li><strong>Profile data</strong>: phone number, postal address (used solely to generate your applications).</li>
              <li><strong>Application data</strong>: jobs you add, uploaded résumés and cover letters, ATS scores.</li>
              <li><strong>Technical data</strong>: minimal session storage required to keep you signed in.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Legal basis &amp; purpose</h2>
            <p>
              We process your data on the basis of <strong>Art. 6(1)(b) GDPR</strong> (performance
              of contract — providing the service you signed up for) and <strong>Art. 6(1)(a)
              GDPR</strong> (your explicit consent during signup) for optional features such as AI
              optimization.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Data isolation &amp; security</h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>Your résumés, cover letters and contact details are stored in a private bucket and protected by row-level security — only you can access them.</li>
              <li>We do not aggregate user-uploaded documents into any shared dataset.</li>
              <li>Communication with our servers is encrypted in transit (TLS).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Interviewer / third-party contact data</h2>
            <p>
              When you research a job, the system may surface publicly listed names of hiring
              managers. This information is processed <strong>ephemerally</strong> and attached
              only to your individual job entry. We do <strong>not</strong> build a shared
              database of recruiter contacts and we do <strong>not</strong> send any email on
              your behalf without an explicit click. This protects against unsolicited
              commercial communication under the German UWG (§ 7 UWG).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Your rights (Art. 15–22 GDPR)</h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>Right of access, rectification, restriction and objection.</li>
              <li>Right to data portability.</li>
              <li>
                <strong>Right to erasure ("right to be forgotten")</strong>: at any time you can
                permanently delete your account and all associated data from{" "}
                <Link to="/settings" className="text-primary underline">Settings → Delete account</Link>.
              </li>
              <li>Right to lodge a complaint with a supervisory authority (e.g. your state's data-protection commissioner).</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">7. Retention</h2>
            <p>
              We retain your data only as long as your account exists. Deleting your account
              purges your profile, jobs and uploaded files immediately and irreversibly.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">8. Subprocessors</h2>
            <p>
              We rely on a small set of EU-compliant infrastructure providers (database,
              storage, AI inference). A current list is available on request.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">9. Contact</h2>
            <p>
              For any privacy request, write to <em>[privacy@yourdomain.example]</em>. We
              respond within 30 days as required by Art. 12(3) GDPR.
            </p>
          </section>
        </div>

        <div className="mt-12 border-t pt-6 text-xs text-muted-foreground">
          This document is a template. Replace bracketed placeholders with your legal entity's
          details before launching publicly.
        </div>
      </main>
    </div>
  );
}
