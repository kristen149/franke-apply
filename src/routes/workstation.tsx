import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowLeft, Upload, FileText, Sparkles, Copy, Download, Loader2,
  UserSearch, CheckCircle2, AlertCircle, Wand2, Lock, X,
  Plus, Trash, Printer, UploadCloud, Globe, Palette, Layout, User
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AppShell } from "@/components/AppShell";
import { PaywallModal } from "@/components/PaywallModal";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useJobs } from "@/lib/jobs";
import {
  analyzeAts, generateCoverLetter, translateCv,
  type UploadedFile, type AtsResult, type CVStructure
} from "@/lib/aiWorkstation.functions";
import { downloadCoverLetterPdf } from "@/lib/coverLetterPdf";
import { toast } from "sonner";
import { CVTranslatorWorkspace } from "@/components/CVTranslatorWorkspace";

const searchSchema = z.object({ jobId: z.string().optional() });

export const Route = createFileRoute("/workstation")({
  validateSearch: (s) => searchSchema.parse(s),
  component: WorkstationPage,
});

type Mode = "din" | "modern" | "match";

const ACCEPT = ".pdf,.txt,.md";
const MAX_BYTES = 6 * 1024 * 1024;

async function fileToUpload(f: File): Promise<UploadedFile> {
  if (f.size > MAX_BYTES) throw new Error("File is larger than 6 MB.");
  const buf = await f.arrayBuffer();
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return { name: f.name, mimeType: f.type || "application/octet-stream", data: btoa(bin) };
}

function WorkstationPage() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { jobs, updateJob } = useJobs();
  const { jobId } = Route.useSearch();
  const job = useMemo(() => jobs.find((j) => j.id === jobId) ?? jobs[0], [jobs, jobId]);

  const [jd, setJd] = useState(job?.description ?? "");
  const [resume, setResume] = useState<UploadedFile | null>(null);
  const [coverLetter, setCoverLetter] = useState<UploadedFile | null>(null);
  const [mode, setMode] = useState<Mode>("din");
  const [letter, setLetter] = useState("");
  const [generating, setGenerating] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [refine, setRefine] = useState("");
  const [paywall, setPaywall] = useState(false);
  const [ats, setAts] = useState<AtsResult | null>(null);
  const [activeTab, setActiveTab] = useState<"coverletter" | "translator">("coverletter");
  const isFree = user?.plan === "free";

  const runAts = useServerFn(analyzeAts);
  const runGenerate = useServerFn(generateCoverLetter);

  useEffect(() => {
    setJd(job?.description ?? "");
    setAts(null);
    setLetter("");
  }, [job?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (job && job.description !== jd) {
      setJd(job.description ?? "");
    }
  }, [job?.description]);

  const analyze = async () => {
    if (!resume) { toast.error(t("ws.needResume")); return; }
    if (!jd.trim() || jd.trim().length < 30) { toast.error(t("ws.needJd")); return; }
    setAnalyzing(true);
    try {
      const result = await runAts({ data: { resume, jobDescription: jd, lang } });
      setAts(result);
      toast.success(t("ws.atsDone"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ATS analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const generate = async () => {
    if (!jd.trim() || jd.trim().length < 30) { toast.error(t("ws.needJd")); return; }
    setGenerating(true);
    try {
      const result = await runGenerate({
        data: {
          jobDescription: jd,
          mode,
          lang,
          company: job?.company ?? "",
          role: job?.title ?? "",
          resume: resume ?? undefined,
          coverLetter: coverLetter ?? undefined,
          refine,
        },
      });
      setLetter(result.letter);
      toast.success(t("common.generated"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8">
        <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> {t("ws.back")}
        </Link>

        <h1 className="mb-4 text-xl font-bold md:text-2xl">
          {job ? (
            <>
              {job.title}
              <span className="ml-2 font-normal text-muted-foreground">· {job.company}</span>
            </>
          ) : (
            "AI Workstation"
          )}
        </h1>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <TabsList className="no-print mb-6 grid w-full max-w-[400px] grid-cols-2">
            <TabsTrigger value="coverletter">{t("ws.tabs.cl")}</TabsTrigger>
            <TabsTrigger value="translator">{t("ws.tabs.cv")}</TabsTrigger>
          </TabsList>

          <TabsContent value="coverletter">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* LEFT */}
              <div className="space-y-4">
                <Card title={t("ws.left.title")}>
                  <Label className="text-xs font-medium text-muted-foreground">{t("ws.jdLabel")}</Label>
                  <Textarea
                    rows={6}
                    value={jd}
                    onChange={(e) => {
                      const val = e.target.value;
                      setJd(val);
                      if (job) {
                        updateJob(job.id, { description: val });
                      }
                    }}
                    placeholder={t("ws.jdPlaceholder")}
                    className="mt-1.5"
                  />
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <Dropzone label={t("ws.uploadResume")} hint={t("ws.dropHint")} file={resume} onFile={setResume} />
                    <Dropzone label={t("ws.uploadCL")} hint={t("ws.dropHint")} file={coverLetter} onFile={setCoverLetter} />
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">{t("ws.fileTypes")}</p>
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
                      {job?.interviewerEmail && (
                        <a
                          href={`mailto:${job.interviewerEmail}`}
                          className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          {job.interviewerEmail}
                        </a>
                      )}
                    </div>
                  </div>
                </Card>

                <Card title={t("ws.ats.title")}>
                  {!ats && !analyzing ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface p-6 text-center">
                      <p className="text-sm text-muted-foreground">{t("ws.atsEmpty")}</p>
                      <Button size="sm" onClick={analyze} disabled={!resume || !jd.trim()} className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover">
                        <Sparkles className="h-3.5 w-3.5" /> {t("ws.runAts")}
                      </Button>
                    </div>
                  ) : analyzing ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-surface p-8 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> {t("ws.atsAnalyzing")}
                    </div>
                  ) : ats ? (
                    <>
                      <div className="flex items-center gap-6">
                        <RadialScore value={ats.score} />
                        <div className="flex-1 space-y-3">
                          <div>
                            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber">
                              <CheckCircle2 className="h-3.5 w-3.5" /> {t("ws.ats.matched")}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {ats.matched.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                              {ats.matched.map((k) => (
                                <span key={k} className="rounded-full bg-amber/10 px-2 py-0.5 text-xs font-medium text-amber">{k}</span>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                              <AlertCircle className="h-3.5 w-3.5" /> {t("ws.ats.missing")}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {ats.missing.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
                              {ats.missing.map((k) => (
                                <span key={k} className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">{k}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                      {ats.summary && (
                        <p className="mt-4 rounded-lg bg-surface p-3 text-xs leading-relaxed text-foreground/80">{ats.summary}</p>
                      )}
                      <div className="mt-3 flex justify-end">
                        <Button size="sm" variant="ghost" onClick={analyze} disabled={analyzing} className="gap-1.5 text-xs">
                          <Wand2 className="h-3 w-3" /> {t("ws.atsRecalc")}
                        </Button>
                      </div>
                    </>
                  ) : null}
                </Card>

                <Button onClick={generate} disabled={generating} size="lg" className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary-hover">
                  {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {coverLetter ? t("ws.optimize") : t("ws.generate")}
                </Button>
              </div>

              {/* RIGHT */}
              <div className="space-y-4">
                <Card title={t("ws.right.title")}>
                  <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
                    <TabsList className="grid w-full grid-cols-3 gap-1">
                      <TabsTrigger value="din" className="truncate px-2 text-xs sm:text-sm">{t("ws.mode.din")}</TabsTrigger>
                      <TabsTrigger value="modern" className="truncate px-2 text-xs sm:text-sm">{t("ws.mode.modern")}</TabsTrigger>
                      <TabsTrigger value="match" className="truncate px-2 text-xs sm:text-sm">{t("ws.mode.match")}</TabsTrigger>
                    </TabsList>
                  </Tabs>

                  <div className="relative mt-4">
                    {letter ? (
                      <Textarea
                        value={letter}
                        onChange={(e) => setLetter(e.target.value)}
                        spellCheck
                        className="min-h-[420px] max-h-[480px] resize-y rounded-xl border bg-surface p-6 font-mono text-[13px] leading-relaxed text-foreground focus-visible:ring-1 focus-visible:ring-primary"
                        placeholder={t("ws.letterEmpty")}
                        readOnly={isFree}
                      />
                    ) : (
                      <div className="max-h-[480px] min-h-[420px] overflow-y-auto rounded-xl border bg-surface p-6 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-foreground">
                        <span className="text-muted-foreground font-sans">{t("ws.letterEmpty")}</span>
                      </div>
                    )}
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
                  {letter && !isFree && (
                    <p className="mt-2 text-[11px] text-muted-foreground">{t("ws.editHint")}</p>
                  )}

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
                      onClick={() => {
                        if (isFree) { setPaywall(true); return; }
                        try {
                          downloadCoverLetterPdf({
                            letter,
                            applicantName: user?.fullName,
                            applicantEmail: user?.email,
                            applicantPhone: user?.profile?.phone,
                            applicantAddress: user?.profile?.addressLine,
                            company: job?.company,
                            role: job?.title,
                            lang,
                          });
                          toast.success(t("ws.downloaded"));
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : "PDF export failed");
                        }
                      }}
                    >
                      {isFree ? <Lock className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                      {t("ws.download")}
                    </Button>
                    <div className="ml-auto flex flex-1 gap-2 min-w-[240px]">
                      <Input placeholder={t("ws.refine")} value={refine} onChange={(e) => setRefine(e.target.value)} className="h-9" />
                      <Button size="sm" className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover" onClick={generate} disabled={generating}>
                        <Wand2 className="h-3.5 w-3.5" /> {t("ws.refineBtn")}
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="translator">
            <CVTranslatorWorkspace />
          </TabsContent>
        </Tabs>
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

function Dropzone({
  label, hint, file, onFile,
}: { label: string; hint: string; file: UploadedFile | null; onFile: (f: UploadedFile | null) => void }) {
  const [busy, setBusy] = useState(false);
  const handle = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    try {
      const u = await fileToUpload(f);
      onFile(u);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="relative">
      <label className="group flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-surface px-4 py-6 text-center transition-colors hover:border-primary hover:bg-primary-soft/40">
        <input
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => handle(e.target.files?.[0] ?? undefined)}
        />
        <div className="rounded-full bg-card p-2 shadow-soft group-hover:bg-primary-soft">
          {busy ? <Loader2 className="h-4 w-4 animate-spin text-primary" />
            : file ? <FileText className="h-4 w-4 text-primary" />
            : <Upload className="h-4 w-4 text-muted-foreground group-hover:text-primary" />}
        </div>
        <div className="text-xs font-semibold text-foreground">{label}</div>
        <div className="text-[11px] text-muted-foreground line-clamp-1 max-w-[180px]">{file?.name ?? hint}</div>
      </label>
      {file && (
        <button
          type="button"
          onClick={(e) => { e.preventDefault(); onFile(null); }}
          aria-label="Remove file"
          className="absolute right-1.5 top-1.5 rounded-full bg-card p-1 text-muted-foreground shadow-soft hover:bg-destructive hover:text-destructive-foreground"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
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
