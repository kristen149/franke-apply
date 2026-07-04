import { createFileRoute, Link } from "@tanstack/react-router";
import { generateMeta } from "@/lib/seo";
import { Check, Sparkles, Linkedin } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () =>
    generateMeta({
      title: "Pricing — frankeApply",
      description:
        "frankeApply pricing: start free, upgrade to Premium for €7.99/month for unlimited applications and AI cover letters.",
      url: "https://frankeapply.com/pricing",
      image: "https://frankeapply.com/og-image.png",
    }),
});

const freeFeatures = [
  "Track unlimited job applications with kanban board",
  "Join the career community to share experience",
  "7-day free trial (unlock all premium features)",
  "Buy premium to continue checking ATS and salary after trial",
];

const premiumFeatures = [
  "AI-generated cover letters tailored to each position",
  "Unlimited ATS compatibility scoring",
  "Unlimited salary insights for each position",
  "AI job search across Germany",
  "Automatic German English CV translation",
  "Cancel anytime",
];

function PricingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link to="/">
            <Logo className="h-7 w-auto" />
          </Link>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link to="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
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
            Start with a 7-day free trial to unlock all premium features. Buy premium to continue checking ATS, salary, and using other features.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {/* Free */}
          <div className="rounded-2xl border bg-card p-8 shadow-sm">
            <h2 className="text-lg font-semibold">Free Trial</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              7-day full access trial of all premium features.
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-bold">€0</span>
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
              <Button variant="outline" className="w-full">
                Start 7-day free trial
              </Button>
            </Link>
          </div>

          {/* Premium */}
          <div className="relative rounded-2xl border-2 border-primary bg-card p-8 shadow-md">
            <div className="absolute -top-3 left-8 rounded-full bg-primary px-3 py-0.5 text-xs font-medium text-primary-foreground">
              Most popular
            </div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">Premium</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Unlimited applications and AI for serious job seekers.
            </p>
            <div className="mt-6 flex flex-col gap-1">
              <div className="text-sm text-muted-foreground line-through decoration-red-500/50 decoration-2 font-medium">
                €14.99
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold">€7.99</span>
                <span className="text-sm text-muted-foreground">/ month</span>
              </div>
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
              Billed monthly via PayPal. VAT included where applicable.
            </p>
          </div>
        </div>

        <section className="mx-auto mt-16 max-w-2xl space-y-6 text-sm text-muted-foreground">
          <div>
            <h3 className="text-base font-semibold text-foreground">Who am I buying from?</h3>
            <p className="mt-1">
              frankeApply is operated by <strong>Franke Personal</strong>. Payments are processed
              securely by PayPal, who handles all billing and invoicing.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">Can I cancel anytime?</h3>
            <p className="mt-1">
              Yes. Cancel from Settings or via your PayPal account settings at any time. You keep
              access until the end of the current paid period.
            </p>
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">Need help or support?</h3>
            <p className="mt-1">
              If you have any billing or technical questions, feel free to contact our team anytime
              at <strong>tran@frankepersonal.de</strong>.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-6 py-6 text-xs text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} Franke Personal</span>
          <div className="flex gap-4 items-center">
            <a
              href="https://www.linkedin.com/company/frankeapply/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground flex items-center gap-1.5"
            >
              <Linkedin className="h-4 w-4" />
              <span>LinkedIn</span>
            </a>
            <Link to="/terms" className="hover:text-foreground">
              Terms
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link to="/impressum" className="hover:text-foreground">
              Impressum
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
