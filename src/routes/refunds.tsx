import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/refunds")({
  component: RefundsPage,
  head: () => ({
    meta: [
      { title: "Refund Policy — frankeApply" },
      { name: "description", content: "frankeApply offers a 14-day money-back guarantee on subscriptions, handled by Paddle." },
    ],
  }),
});

function RefundsPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-6">
          <Link to="/"><Logo className="h-7 w-auto" /></Link>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link to="/terms" className="hover:text-foreground">Terms</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Refund Policy</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Effective: {new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })}
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground/85">
          <section>
            <h2 className="text-lg font-semibold text-foreground">14-day money-back guarantee</h2>
            <p>
              frankeApply (operated by <strong>Franke Personal</strong>) offers a{" "}
              <strong>14-day money-back guarantee</strong> on all premium subscription purchases.
              If you're not satisfied with your purchase, you can request a full refund within 14
              days of the order date.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">How to request a refund</h2>
            <p>
              Refunds are processed by our payment provider and Merchant of Record,{" "}
              <strong>Paddle</strong>. To request a refund:
            </p>
            <ol className="list-decimal space-y-1 pl-6">
              <li>
                Visit <a href="https://paddle.net" target="_blank" rel="noopener noreferrer" className="text-primary underline">paddle.net</a>{" "}
                and look up your order using the email address you used at checkout.
              </li>
              <li>Open the relevant order and follow the "Request a refund" flow.</li>
              <li>
                Alternatively, email us at{" "}
                <a href="mailto:support@frankeapply.com" className="text-primary underline">support@frankeapply.com</a>{" "}
                and we'll forward your request to Paddle on your behalf.
              </li>
            </ol>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">After the 14-day window</h2>
            <p>
              After the 14-day period, refund requests are reviewed on a case-by-case basis under
              Paddle's{" "}
              <a href="https://www.paddle.com/legal/refund-policy" target="_blank" rel="noopener noreferrer" className="text-primary underline">refund policy</a>,
              for example in case of a technical issue that prevented you from using the service.
              Cancelling a subscription stops future renewals; you keep access until the end of
              the current paid period.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">Statutory rights</h2>
            <p>
              This policy is offered in addition to, and does not affect, your statutory consumer
              rights under EU and German law.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
