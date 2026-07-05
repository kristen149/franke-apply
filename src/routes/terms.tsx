import { createFileRoute, Link } from "@tanstack/react-router";
import { generateMeta } from "@/lib/seo";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () =>
    generateMeta({
      title: "frankeApply – Terms of Service",
      description: "Read the terms governing the use of frankeApply.",
      url: "https://frankeapply.com/terms",
      image: "https://frankeapply.com/og-image.png",
    }),
});

function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link to="/">
            <Logo className="h-7 w-auto" />
          </Link>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <Link to="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link to="/impressum" className="hover:text-foreground">
              Impressum
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Effective: 01 May 2026
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground/85">
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              1. Who you are contracting with
            </h2>
            <p>
              frankeApply is operated by <strong>Franke Personal</strong> ("we", "us"). By creating
              an account or using the service you enter a contract with Franke Personal and agree to
              these Terms and to our{" "}
              <Link to="/privacy" className="text-primary underline">
                Privacy Policy
              </Link>
              . You confirm you are of legal age and, if acting for an organisation, that you have
              authority to bind it.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. The service &amp; AI features</h2>
            <p>
              frankeApply provides tools to track job applications, translate/optimize résumés, and generate cover letters. 
              We use advanced artificial intelligence, including Google Gemini and open-source models from Mistral AI, to power our AI-assisted features. 
              <strong>Use of these AI features is completely voluntary</strong>; they will only process your documents and descriptions if you explicitly agree to use them by invoking the feature (such as clicking "Generate Cover Letter", "Translate CV", or "Analyze Your CV").
            </p>
            <p className="mt-2">
              Uploading or inputting a CV/résumé is entirely optional, and you have the sole right to decide whether to save your CV on the platform.
            </p>
            <p className="mt-2">
              For ATS score checking features, frankeApply does <strong>not</strong> save or store your uploaded résumé or cover letter on the system database or server files. The content is processed ephemerally in memory to calculate your score. Once you navigate away from the page, switch tabs, or close the session, the uploaded files will automatically disappear from memory and cannot be recovered.
            </p>
            <p className="mt-2">
              We do not guarantee uninterrupted or error-free operation, nor do we guarantee any employment outcome. Outputs from AI features may contain inaccuracies; you are solely responsible for reviewing and verifying them before use.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Acceptable use</h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>
                No unlawful use, fraud, spam, or infringement of others' intellectual property.
              </li>
              <li>
                No bulk or unsolicited commercial messaging through the platform (see § 7 UWG).
              </li>
              <li>
                No probing, scanning, scraping, reverse-engineering, or interference with the
                security or integrity of the service.
              </li>
              <li>
                You are responsible for the accuracy of the personal data and résumés you upload,
                and for keeping your account credentials confidential.
              </li>
              <li>Outreach emails are only sent after your explicit, manual confirmation.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Intellectual property</h2>
            <p>
              Franke Personal retains all rights, title and interest in the frankeApply service,
              including its software, design, documentation, and branding. We grant you a limited,
              non-exclusive, non-transferable right to use the service for your personal job-search
              purposes under your active plan. You retain ownership of the content you upload
              (résumés, cover-letter drafts, application data) and grant us a limited licence to
              host and process it solely to provide the service. You must have the rights to any
              content you upload.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Payments &amp; Invoicing</h2>
            <p>
              Payments for premium subscriptions are processed securely via <strong>PayPal</strong>.
              By purchasing a subscription, you authorize PayPal to charge the designated payment
              method for the recurring fee. PayPal handles billing, transaction history, and
              cancellations under their billing policies.
            </p>
            <p>
              Premium subscriptions renew automatically each billing period until cancelled. You can
              cancel any time from Settings or directly in your PayPal account settings;
              cancellation stops future renewals and your access continues until the end of the
              current paid period.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">
              6. Subscriptions &amp; Digital Access
            </h2>
            <p>
              Due to the immediate digital availability and AI generation resources provided upon
              subscription, all purchases are final and non-refundable unless required by applicable
              mandatory law. Subscriptions can be cancelled at any time to prevent future billing
              cycles.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">
              7. Suspension &amp; termination
            </h2>
            <p>
              We may suspend or terminate access in case of material breach of these Terms,
              non-payment, security or fraud risk, or repeated or serious policy violations. You may
              delete your account at any time; upon deletion all your data is purged irreversibly,
              subject to retention periods required by law (see Privacy Policy § 7).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">8. Warranties &amp; liability</h2>
            <p>
              The service is provided on an "as is" and "as available" basis. To the fullest extent
              permitted by law, we disclaim all implied warranties (merchantability, fitness for a
              particular purpose, non-infringement) and our aggregate liability is limited to the
              fees you paid to us in the 12 months preceding the event giving rise to the claim. We
              are not liable for indirect, consequential, special or incidental damages (including
              loss of profits, data, or goodwill). Nothing in these Terms limits liability that
              cannot be limited by law (e.g. for fraud, death, or personal injury). Statutory
              consumer rights remain unaffected.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">9. Governing law</h2>
            <p>These Terms are governed by the laws of the Federal Republic of Germany.</p>
          </section>
        </div>
      </main>
    </div>
  );
}
