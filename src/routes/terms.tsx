import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/terms")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Terms of Service — frankeApply" },
      { name: "description", content: "The terms governing your use of frankeApply." },
    ],
  }),
});

function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link to="/"><Logo className="h-7 w-auto" /></Link>
          <Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground">
            Privacy
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Effective: {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground/85">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Acceptance</h2>
            <p>By creating an account you agree to these Terms and to our{" "}
              <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">2. The service</h2>
            <p>frankeApply provides tools to track job applications and generate cover letters. We do not guarantee employment outcomes.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Acceptable use</h2>
            <ul className="list-disc space-y-1 pl-6">
              <li>No bulk or unsolicited commercial messaging through the platform (see § 7 UWG).</li>
              <li>You are responsible for the accuracy of the personal data and résumés you upload.</li>
              <li>Outreach emails are only sent after your explicit, manual confirmation.</li>
            </ul>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Subscription &amp; billing</h2>
            <p>Premium plans renew monthly until cancelled. You can cancel any time from Settings.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Termination</h2>
            <p>You may delete your account at any time. Upon deletion all your data is purged irreversibly.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Liability</h2>
            <p>To the extent permitted by law, our liability for indirect damages is excluded. Statutory consumer rights remain unaffected.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">7. Governing law</h2>
            <p>These Terms are governed by the laws of the Federal Republic of Germany.</p>
          </section>
        </div>

        <div className="mt-12 border-t pt-6 text-xs text-muted-foreground">
          Template document — replace with your legal counsel's wording before launch.
        </div>
      </main>
    </div>
  );
}
