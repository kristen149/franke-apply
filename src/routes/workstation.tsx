import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowLeft, Upload, FileText, Sparkles, Copy, Download, Loader2,
  UserSearch, CheckCircle2, AlertCircle, Wand2, Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppShell } from "@/components/AppShell";
import { PaywallModal } from "@/components/PaywallModal";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useJobs } from "@/lib/jobs";
import { toast } from "sonner";

const searchSchema = z.object({ jobId: z.string().optional() });

export const Route = createFileRoute("/workstation")({
  validateSearch: (s) => searchSchema.parse(s),
  component: WorkstationPage,
});

type Mode = "din" | "modern" | "match";

const MATCHED = ["Python", "Spark", "Azure", "dbt", "Stakeholder", "Agile"];
const MISSING = ["Kafka", "Terraform", "GDPR"];

function WorkstationPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { jobs } = useJobs();
  const { jobId } = Route.useSearch();
  const job = useMemo(() => jobs.find((j) => j.id === jobId) ?? jobs[0], [jobs, jobId]);
  const [jd, setJd] = useState(job?.description ?? "");
  const [resumeFile, setResumeFile] = useState<string | null>(null);
  const [clFile, setClFile] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("din");
  const [letter, setLetter] = useState("");
  const [generating, setGenerating] = useState(false);
  const [refine, setRefine] = useState("");
  const [paywall, setPaywall] = useState(false);
  const isFree = user?.plan === "free";

  useEffect(() => { setJd(job?.description ?? ""); }, [job]);

  const ats = job?.atsScore ?? 75;

  const generate = () => {
    setGenerating(true);
    setTimeout(() => {
      setLetter(buildLetter(mode, job?.company ?? "the company", job?.title ?? "the role", lang));
      setGenerating(false);
      toast.success(t("common.generated"));
    }, 1100);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8">
        <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {t("ws.back")}
        </Link>

        {job && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold md:text-2xl">{job.title}</h1>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">{job.company}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* LEFT */}
          <div className="space-y-4">
            <Card title={t("ws.left.title")}>
              <Label className="text-xs font-medium text-muted-foreground">{t("ws.jdLabel")}</Label>
              <Textarea
                rows={6}
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder={t("ws.jdPlaceholder")}
                className="mt-1.5"
              />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Dropzone label={t("ws.uploadResume")} hint={t("ws.dropHint")} file={resumeFile} onFile={setResumeFile} />
                <Dropzone label={t("ws.uploadCL")} hint={t("ws.dropHint")} file={clFile} onFile={setClFile} />
              </div>
            </Card>

            <Card title={t("ws.intel.title")} icon={<UserSearch className="h-4 w-4 text-primary" />}>
              <div className="flex items-start gap-3 rounded-xl bg-primary-soft/50 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                  {(job?.interviewerName ?? "HR").slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-wider text-primary">{t("ws.intel.found")}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber/10 px-2 py-0.5 text-[10px] font-medium text-amber">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber" />
                      {t("ws.intel.status")}
                    </span>
                  </div>
                  <div className="mt-0.5 font-semibold text-foreground">
                    {job?.interviewerName ?? t("ws.intel.fallback")}
                  </div>
                  {job?.interviewerRole && (
                    <div className="text-sm text-muted-foreground">{job.interviewerRole}</div>
                  )}
                </div>
              </div>
            </Card>

            <Card title={t("ws.ats.title")}>
              <div className="flex items-center gap-6">
                <RadialScore value={ats} />
                <div className="flex-1 space-y-3">
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {t("ws.ats.matched")}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MATCHED.map((k) => (
                        <span key={k} className="rounded-full bg-amber/10 px-2 py-0.5 text-xs font-medium text-amber">{k}</span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                      <AlertCircle className="h-3.5 w-3.5" /> {t("ws.ats.missing")}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MISSING.map((k) => (
                        <span key={k} className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">{k}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            <Button onClick={generate} disabled={generating} size="lg" className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary-hover">
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {t("ws.generate")}
            </Button>
          </div>

          {/* RIGHT */}
          <div className="space-y-4">
            <Card title={t("ws.right.title")}>
              <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="din">{t("ws.mode.din")}</TabsTrigger>
                  <TabsTrigger value="modern">{t("ws.mode.modern")}</TabsTrigger>
                  <TabsTrigger value="match">{t("ws.mode.match")}</TabsTrigger>
                </TabsList>
              </Tabs>

              <div className="relative mt-4">
                <div className="max-h-[480px] min-h-[420px] overflow-y-auto rounded-xl border bg-surface p-6 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-foreground">
                  {letter || <span className="text-muted-foreground font-sans">Click "Generate" to draft a cover letter using the selected mode.</span>}
                </div>
                {isFree && letter && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 rounded-b-xl bg-gradient-to-t from-card via-card/95 to-transparent">
                    <div className="pointer-events-auto absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
                        <Lock className="h-3 w-3" /> {t("ws.locked")}
                      </div>
                      <Button size="sm" onClick={() => setPaywall(true)} className="bg-primary text-primary-foreground hover:bg-primary-hover">
                        {t("usage.upgrade")}
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => { navigator.clipboard.writeText(letter); toast.success(t("common.copied")); }}
                  disabled={!letter}
                >
                  <Copy className="h-3.5 w-3.5" /> {t("ws.copy")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={!letter}
                  onClick={() => { if (isFree) setPaywall(true); else toast.success("Downloading PDF…"); }}
                >
                  {isFree ? <Lock className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                  {t("ws.download")}
                </Button>
                <div className="ml-auto flex flex-1 gap-2 min-w-[240px]">
                  <Input placeholder={t("ws.refine")} value={refine} onChange={(e) => setRefine(e.target.value)} className="h-9" />
                  <Button size="sm" className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover" onClick={generate}>
                    <Wand2 className="h-3.5 w-3.5" /> {t("ws.refineBtn")}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <PaywallModal open={paywall} onOpenChange={setPaywall} />
    </AppShell>
  );
}

function Card({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Dropzone({ label, hint, file, onFile }: { label: string; hint: string; file: string | null; onFile: (n: string) => void }) {
  return (
    <label className="group flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-surface px-4 py-6 text-center transition-colors hover:border-primary hover:bg-primary-soft/40">
      <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0].name)} />
      <div className="rounded-full bg-card p-2 shadow-soft group-hover:bg-primary-soft">
        {file ? <FileText className="h-4 w-4 text-primary" /> : <Upload className="h-4 w-4 text-muted-foreground group-hover:text-primary" />}
      </div>
      <div className="text-xs font-semibold text-foreground">{label}</div>
      <div className="text-[11px] text-muted-foreground line-clamp-1">{file ?? hint}</div>
    </label>
  );
}

function RadialScore({ value }: { value: number }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ats-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec7018" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r={r} className="fill-none stroke-border" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={r}
          stroke="url(#ats-grad)"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-foreground">{value}%</span>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Match</span>
      </div>
    </div>
  );
}

function buildLetter(mode: Mode, company: string, role: string, lang: "EN" | "DE") {
  const de = lang === "DE";
  if (mode === "din") {
    return de
? `Anna Müller
Musterstraße 12
10115 Berlin
anna.mueller@example.de · +49 170 1234567

${company}
Personalabteilung
Musterplatz 1
80331 München                                                            Berlin, 22.06.2026


Bewerbung als ${role}
Referenz: Stellenanzeige auf StepStone

Sehr geehrte Damen und Herren,

mit großem Interesse habe ich Ihre Ausschreibung gelesen. Mit über fünf Jahren
Erfahrung in der Konzeption und Implementierung skalierbarer Datenpipelines auf
Azure, Spark und dbt bringe ich genau die Kompetenzen mit, die Sie suchen.

In meiner aktuellen Position verantworte ich die End-to-End-Datenplattform eines
DAX-Unternehmens und konnte Verarbeitungszeiten um 60 % senken. Besonders reizt
mich an ${company} die Verbindung aus Ingenieurskunst und gesellschaftlicher
Verantwortung.

Über die Gelegenheit zu einem persönlichen Gespräch würde ich mich sehr freuen.

Mit freundlichen Grüßen

Anna Müller`
: `Anna Müller
Musterstraße 12
10115 Berlin
anna.mueller@example.de · +49 170 1234567

${company}
Human Resources
Musterplatz 1
80331 Munich                                                              Berlin, 22.06.2026


Application for the position of ${role}
Reference: Job posting on StepStone

Dear Hiring Team,

I read your job posting with great interest. With more than five years of
experience designing and operating scalable data pipelines on Azure, Spark and
dbt, I bring exactly the skill set you are looking for.

In my current role I own the end-to-end data platform of a DAX-listed company
and reduced processing times by 60%. What draws me to ${company} is the
combination of engineering excellence and societal responsibility.

I would welcome the opportunity to discuss my application in a personal
interview.

Kind regards,

Anna Müller`;
  }
  if (mode === "modern") {
    return de
? `Hallo ${company}-Team,

als Data Engineer mit Leidenschaft für saubere Pipelines und messbare
Business-Wirkung möchte ich Teil Ihrer Mission werden — ${role}.

Was ich mitbringe
• 5+ Jahre Python, Spark, Azure & dbt
• End-to-End Ownership einer Plattform mit > 200 Mio. Events/Tag
• Mentoring & cross-funktionale Zusammenarbeit

Warum ${company}? Ihre offene Engineering-Kultur und Ihr Fokus auf Datenethik
passen perfekt zu meiner Arbeitsweise.

Lassen Sie uns sprechen.

Anna Müller`
: `Hi ${company} team,

As a data engineer passionate about clean pipelines and measurable business
impact, I would love to join your mission as ${role}.

What I bring
• 5+ years of Python, Spark, Azure & dbt
• End-to-end ownership of a platform processing 200M+ events/day
• Mentoring & cross-functional collaboration

Why ${company}? Your open engineering culture and focus on data ethics match
exactly how I like to work.

Looking forward to talking.

Anna Müller`;
  }
  return de
? `Sehr geehrtes ${company}-Team,

Ihre Anforderungen an Python, Spark, Azure, dbt sowie an die Zusammenarbeit
mit Fachbereichen decken sich exakt mit meinem aktuellen Tätigkeitsprofil. In
den letzten 5 Jahren habe ich Datenplattformen entworfen, die genau die in
Ihrer Stellenausschreibung beschriebenen Probleme lösen — von Stream-Ingest
bis Self-Service-Analytics.

Ich freue mich auf Ihr Feedback.

Anna Müller`
: `Dear ${company} team,

Your requirements around Python, Spark, Azure, dbt and partnering with business
stakeholders match my current scope exactly. Over the past 5 years I have
designed data platforms solving the very problems described in your posting —
from stream ingest to self-service analytics.

Looking forward to your feedback.

Anna Müller`;
}
