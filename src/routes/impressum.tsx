import { createFileRoute, Link } from "@tanstack/react-router";
import { generateMeta } from "@/lib/seo";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/impressum")({
  component: ImpressumPage,
  head: () =>
    generateMeta({
      title: "frankeApply – Impressum",
      description: "Legal notice and contact information for frankeApply.",
      url: "https://frankeapply.com/impressum",
      image: "https://frankeapply.com/og-image.png",
    }),
});

function ImpressumPage() {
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
            <Link to="/terms" className="hover:text-foreground">
              Terms
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Impressum</h1>
        <p className="mt-2 text-sm text-muted-foreground">Legal Notice (Imprint)</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-foreground/85">
          <section className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Angaben gemäß § 5 TMG</h2>
            <p className="font-semibold text-foreground">Kris Tran</p>
            <p>Geibelstrasse 22</p>
            <p>90459 Nürnberg</p>
            <p>Germany</p>
          </section>

          <section className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Kontakt</h2>
            <p>
              Telefon: +49 176 56153367
            </p>
            <p>
              E-Mail:{" "}
              <a href="mailto:tran@frankepersonal.de" className="text-primary underline">
                tran@frankepersonal.de
              </a>
            </p>
          </section>


          <section className="space-y-1">
            <h2 className="text-lg font-semibold text-foreground">Redaktionell verantwortlich</h2>
            <p>Kris Tran</p>
            <p>Geibelstrasse 22</p>
            <p>90459 Nürnberg</p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">EU-Streitschlichtung</h2>
            <p>
              Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:{" "}
              <a
                href="https://ec.europa.eu/consumers/odr"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                https://ec.europa.eu/consumers/odr
              </a>
              .<br />
              Unsere E-Mail-Adresse finden Sie oben im Impressum.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">
              Verbraucherstreitbeilegung/Universalschlichtungsstelle
            </h2>
            <p>
              Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
              Verbraucherschlichtungsstelle teilzunehmen.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
