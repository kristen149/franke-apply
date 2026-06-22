import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () => ({
    meta: [
      { title: "Pricing — frankeApply" },
      {
        name: "description",
        content:
          "frankeApply pricing: start free, upgrade to Premium for €14.99/month for unlimited applications and AI cover letters.",
      },
      { property: "og:title", content: "Pricing — frankeApply" },
      {
        property: "og:description",
        content: "Start free. Upgrade to Premium for €14.99/month.",
      },
    ],
  }),
});

const freeFeatures = [
  "Track up to 5 job applications",
  "Kanban board with stages",
  "Basic résumé storage",
  "GDPR-compliant data handling",
];

const premiumFeatures = [
  "Unlimited job applications",
  "AI-generated cover letters tailored to each job",
  "ATS compatibility scoring",
  "AI job search across boards",
  "Priority email support",
  "Cancel anytime — 14-day money-back guarantee",
];

function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link to="/"><Logo className="h-7 w-auto" /></Link>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link to="/terms" className="hover:text-foreground">Terms</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link to="/refunds" className="hover:text-foreground">Refunds</Link>
            <Link to="/auth">
              <Button size="sm">Sign in</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Simple, transparent pricing
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground">
            Start tracking your job search for free. Upgrade when you want unlimited
            applications and AI-powered cover letters.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Free */}
          <div className="rounded-2xl border bg-card p-8 shadow-sm">
            <h2 className="text-lg font-semibold">Free</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Everything you need to get started.
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-bold">€0</span>
              <span className="text-sm text-muted-foreground">/ forever</span>
            </div>
            <ul className="mt-6 space-y-3 text-sm">
              {freeFeatures.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Link to="/auth" className="mt-8 block">
              <Button variant="outline" className="w-full">Get started free</Button>
            </Link>
          </div>

          {/* Premium */}
          <div className="relative rounded-2xl border-2 border-primary bg-card p-8 shadow-md">
            <div className="absolute -top-3 left-8 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
              Most popular
            </div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              Premium
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Unlimited applications and AI for serious job seekers.
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-bold">€14.99</span>
              <span className="text-sm text-muted-foreground">/ month</span>
            </div>
            <ul className="mt-6 space-y-3 text-sm">
              {premiumFeatures.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Link to="/auth" className="mt-8 block">
              <Button className="w-full">Start with Premium</Button>
            </Link>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Billed monthly via Paddle, our Merchant of Record. VAT included where applicable.
            </p>
          </div>
        </div>

        <section className="mx-auto mt-16 max-w-2xl space-y-6 text-sm text-muted-foreground">
          <div>
            <h3 className="text-base font-semibold text-foreground">Who am I buying from?</h3>
            <p className="mt-1">
              frankeApply is operated by <strong>Franke Personal</strong>. Payments are processed
              by Paddle.com, who acts as the Merchant of Record and handles billing, VAT, and
              invoicing.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">Can I cancel anytime?</h3>
            <p className="mt-1">
              Yes. Cancel from Settings or the Paddle customer portal at any time — you keep
              access until the end of the current paid period.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">What about refunds?</h3>
            <p className="mt-1">
              We offer a 14-day money-back guarantee. See our{" "}
              <Link to="/refunds" className="text-primary underline">Refund Policy</Link>.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-6 py-6 text-xs text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} Franke Personal</span>
          <div className="flex gap-4">
            <Link to="/terms" className="hover:text-foreground">Terms</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link to="/refunds" className="hover:text-foreground">Refunds</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
