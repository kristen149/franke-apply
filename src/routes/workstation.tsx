import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import {
  ArrowLeft,
  Upload,
  FileText,
  Sparkles,
  Copy,
  Download,
  Loader2,
  SearchAlert,
  Info,
  UserSearch,
  CheckCircle2,
  AlertCircle,
  Wand2,
  Lock,
  X,
  Pencil,
  Plus,
  Trash,
  Printer,
  UploadCloud,
  Globe,
  Palette,
  Layout,
  User,
  ExternalLink,
  BookOpen,
  TrendingUp,
  Bug,
  Code,
  ThumbsUp,
  ThumbsDown,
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
import { useJobs, ATS_FREE_LIMIT } from "@/lib/jobs";
import { supabase } from "@/lib/supabase";
import {
  analyzeAts,
  suggestCourses,
  generateCoverLetter,
  translateCv,
  estimateSalary,
  debugAtsParser,
  type UploadedFile,
  type AtsResult,
  type CVStructure,
  type CourseRec,
  type SalaryResult,
  type AtsDebugResult,
} from "@/lib/aiWorkstation.functions";
import { buildCourseUrl } from "@/lib/courseRecommendations";
import { downloadCoverLetterPdf } from "@/lib/coverLetterPdf";
import { toast } from "sonner";
import { CVTranslatorWorkspace } from "@/components/CVTranslatorWorkspace";
const searchSchema = z.object({ jobId: z.string().optional() });

export const Route = createFileRoute("/workstation")({
  validateSearch: (s) => searchSchema.parse(s),
  component: WorkstationPage,
});

type Mode = "din" | "modern" | "match" | "story";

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

const ATS_CACHE_PREFIX = "fa_ats_";
const SALARY_CACHE_PREFIX = "fa_salary_";
const JOB_ATS_CACHE_PREFIX = "fa_job_ats_";

async function hashInputs(cvData: string, jd: string, lang: string): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${lang}::${jd}::${cvData}`),
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

type AtsCacheEntry = { ats: AtsResult; courses: CourseRec[] };

function isFunctionalCacheAllowed(): boolean {
  try {
    const raw = localStorage.getItem("fa.cookie_consent");
    if (!raw) return true;
    const parsed = JSON.parse(raw);
    return parsed.functional !== false;
  } catch {
    return true;
  }
}

function getAtsCache(hash: string): AtsCacheEntry | null {
  if (!isFunctionalCacheAllowed()) return null;
  try {
    const raw = localStorage.getItem(ATS_CACHE_PREFIX + hash);
    return raw ? (JSON.parse(raw) as AtsCacheEntry) : null;
  } catch {
    return null;
  }
}

function setAtsCache(hash: string, ats: AtsResult, courses: CourseRec[]) {
  if (!isFunctionalCacheAllowed()) return;
  try {
    localStorage.setItem(ATS_CACHE_PREFIX + hash, JSON.stringify({ ats, courses }));
  } catch {
    // Quota exceeded — clear old ATS entries and retry once
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(ATS_CACHE_PREFIX))
        .forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(ATS_CACHE_PREFIX + hash, JSON.stringify({ ats, courses }));
    } catch {
      // silently skip
    }
  }
}

function getJobAtsCache(jobId: string): AtsCacheEntry | null {
  if (!isFunctionalCacheAllowed()) return null;
  try {
    const raw = localStorage.getItem(JOB_ATS_CACHE_PREFIX + jobId);
    return raw ? (JSON.parse(raw) as AtsCacheEntry) : null;
  } catch {
    return null;
  }
}

function setJobAtsCache(jobId: string, ats: AtsResult, courses: CourseRec[]) {
  if (!isFunctionalCacheAllowed()) return;
  try {
    localStorage.setItem(JOB_ATS_CACHE_PREFIX + jobId, JSON.stringify({ ats, courses }));
  } catch {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(JOB_ATS_CACHE_PREFIX))
        .forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(JOB_ATS_CACHE_PREFIX + jobId, JSON.stringify({ ats, courses }));
    } catch {
      // silently skip
    }
  }
}

async function hashSalaryInputs(
  title: string,
  company: string,
  jd: string,
  lang: string,
): Promise<string> {
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`salary::${lang}::${title}::${company}::${jd}`),
  );
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function getSalaryCache(hash: string): SalaryResult | null {
  if (!isFunctionalCacheAllowed()) return null;
  try {
    const raw = localStorage.getItem(SALARY_CACHE_PREFIX + hash);
    return raw ? (JSON.parse(raw) as SalaryResult) : null;
  } catch {
    return null;
  }
}

function setSalaryCache(hash: string, result: SalaryResult) {
  if (!isFunctionalCacheAllowed()) return;
  try {
    localStorage.setItem(SALARY_CACHE_PREFIX + hash, JSON.stringify(result));
  } catch {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(SALARY_CACHE_PREFIX))
        .forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(SALARY_CACHE_PREFIX + hash, JSON.stringify(result));
    } catch {
      // silently skip
    }
  }
}

function formatSalaryRange(min: number, max: number): string {
  const fmt = new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return `€${fmt.format(min)} – €${fmt.format(max)}`;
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
  const [candidateInfo, setCandidateInfo] = useState<{
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
  } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [refine, setRefine] = useState("");
  const [paywall, setPaywall] = useState(false);
  const [atsUsed, setAtsUsed] = useState(0);
  const [salaryUsed, setSalaryUsed] = useState(0);
  const [hasCommunityPost, setHasCommunityPost] = useState(false);
  const [refBonus, setRefBonus] = useState(0);

  // Load this month's usage counters, community-bonus flag, and referral credits.
  useEffect(() => {
    if (!user || user.plan !== "free") return;
    const month = new Date().toISOString().slice(0, 7);
    const storedRef = parseInt(localStorage.getItem(`fa.ref_credits.${user.id}`) ?? "0", 10);
    setRefBonus(storedRef);
    Promise.all([
      supabase
        .from("usage_counters")
        .select("ats_count, salary_count")
        .eq("user_id", user.id)
        .eq("month", month)
        .maybeSingle(),
      supabase.from("profiles").select("has_community_post").eq("id", user.id).single(),
    ]).then(([counters, profile]) => {
      if (counters.data) {
        setAtsUsed(counters.data.ats_count ?? 0);
        setSalaryUsed(counters.data.salary_count ?? 0);
      }
      if (profile.data?.has_community_post) {
        setHasCommunityPost(true);
        localStorage.setItem(`fa.has_comm.${user.id}`, "true");
      }
    });
  }, [user?.id, user?.plan]);

  const isFree = user?.plan === "free";
  // Base limit is 3; community post grants +1, referrals grant +1 per successful invite.
  const freeLimit = ATS_FREE_LIMIT + (hasCommunityPost ? 1 : 0) + refBonus;

  const totalTrialDays = 7 + refBonus * 3 + (hasCommunityPost ? 1 : 0);
  const trialDaysRemaining = user?.createdAt
    ? Math.max(
        0,
        totalTrialDays -
          (new Date().getTime() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24),
      )
    : 0;
  const isTrialActive = isFree && trialDaysRemaining > 0;
  const isLocked = isFree && !isTrialActive;

  const [ats, setAts] = useState<AtsResult | null>(null);
  const [courseRecs, setCourseRecs] = useState<CourseRec[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [salary, setSalary] = useState<SalaryResult | null>(null);
  const [estimatingSalary, setEstimatingSalary] = useState(false);
  const [salaryFeedback, setSalaryFeedback] = useState<"match" | "lower" | null>(null);
  const [activeTab, setActiveTab] = useState<"coverletter" | "translator">("coverletter");
  const [editingContact, setEditingContact] = useState(false);
  const [contactDraft, setContactDraft] = useState({ name: "", email: "", phone: "" });
  const [debugData, setDebugData] = useState<AtsDebugResult | null>(null);
  const [debugLoading, setDebugLoading] = useState(false);
  const [showDebugModal, setShowDebugModal] = useState(false);

  const openContactEdit = () => {
    setContactDraft({
      name: job?.interviewerName ?? "",
      email: job?.interviewerEmail ?? "",
      phone: job?.interviewerPhone ?? "",
    });
    setEditingContact(true);
  };

  const saveContact = () => {
    if (!job) return;
    updateJob(job.id, {
      interviewerName: contactDraft.name.trim() || undefined,
      interviewerEmail: contactDraft.email.trim() || undefined,
      interviewerPhone: contactDraft.phone.trim() || undefined,
    });
    setEditingContact(false);
  };

  const runAts = useServerFn(analyzeAts);
  const runSuggestCourses = useServerFn(suggestCourses);
  const runGenerate = useServerFn(generateCoverLetter);
  const runEstimateSalary = useServerFn(estimateSalary);
  const runDebugAts = useServerFn(debugAtsParser);

  const handleRunDebug = async () => {
    if (!resume) {
      toast.error("Please upload a resume file first.");
      return;
    }
    setDebugLoading(true);
    setShowDebugModal(true);
    setDebugData(null);
    try {
      const res = await runDebugAts({
        data: { resume, jobDescription: jd.trim() || "Sample Job Description", lang },
      });
      setDebugData(res);
    } catch (e: any) {
      toast.error(e?.message || "Debug execution failed");
    } finally {
      setDebugLoading(false);
    }
  };

  useEffect(() => {
    setJd(job?.description ?? "");
    setLetter("");
    setEditingContact(false);
    setSalaryFeedback(job?.salaryFeedback ?? null);

    if (job?.id) {
      // 1. Restore ATS result and courses for this job if previously cached
      const jobAts = getJobAtsCache(job.id);
      if (jobAts) {
        setAts(jobAts.ats);
        setCourseRecs(jobAts.courses);
      } else {
        setAts(null);
        setCourseRecs([]);
      }

      // 2. Restore Salary estimate for this job from cache or job properties
      hashSalaryInputs(job.title ?? "", job.company ?? "", job.description ?? "", lang).then(
        (hash) => {
          const cachedSal = getSalaryCache(hash);
          if (cachedSal) {
            setSalary(cachedSal);
          } else if (job.salaryMin != null && job.salaryMax != null) {
            setSalary({
              min: job.salaryMin,
              max: job.salaryMax,
              currency: job.salaryCurrency || "EUR",
              period: job.salaryPeriod || "year",
              confidence: job.salaryConfidence || "medium",
              factors: [],
              source: job.salarySource || "ai",
            });
          } else {
            setSalary(null);
          }
        },
      );
    } else {
      setAts(null);
      setCourseRecs([]);
      setSalary(null);
    }
  }, [job?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (job && job.description !== jd) {
      setJd(job.description ?? "");
    }
  }, [job?.description]);

  // Dynamic ATS summary re-sync when user switches language
  useEffect(() => {
    if (ats && resume && jd.trim().length >= 30) {
      hashInputs(resume.data, jd.trim(), lang).then((hash) => {
        const cached = getAtsCache(hash);
        if (cached) {
          setAts(cached.ats);
          setCourseRecs(cached.courses);
          if (job) setJobAtsCache(job.id, cached.ats, cached.courses);
        } else {
          runAts({ data: { resume, jobDescription: jd, lang } })
            .then((result) => {
              setAts(result);
              setAtsCache(hash, result, courseRecs);
              if (job) setJobAtsCache(job.id, result, courseRecs);
            })
            .catch(() => {});
        }
      });
    }
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const analyze = async () => {
    if (!resume) {
      toast.error(t("ws.needResume"));
      return;
    }
    if (!jd.trim() || jd.trim().length < 30) {
      toast.error(t("ws.needJd"));
      return;
    }
    if (isLocked) {
      setPaywall(true);
      return;
    }

    const hash = await hashInputs(resume.data, jd.trim(), lang);
    const cached = getAtsCache(hash);
    if (cached) {
      setAts(cached.ats);
      setCourseRecs(cached.courses);
      if (job) {
        updateJob(job.id, { atsScore: cached.ats.score });
        setJobAtsCache(job.id, cached.ats, cached.courses);
      }
      toast.success(t("ws.atsDone"));
      return;
    }

    setAnalyzing(true);
    setCourseRecs([]);
    try {
      const result = await runAts({ data: { resume, jobDescription: jd, lang } });
      setAts(result);
      if (job) updateJob(job.id, { atsScore: result.score });
      toast.success(t("ws.atsDone"));
      let courses: CourseRec[] = [];
      if (result.missing.length > 0) {
        setLoadingCourses(true);
        try {
          courses = await runSuggestCourses({ data: { missing: result.missing } });
          setCourseRecs(courses);
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Course suggestions failed");
        } finally {
          setLoadingCourses(false);
        }
      }
      setAtsCache(hash, result, courses);
      if (job) setJobAtsCache(job.id, result, courses);
      if (isFree && user) {
        const month = new Date().toISOString().slice(0, 7);
        supabase.rpc("increment_ats_count", { p_month: month }).then(({ data }) => {
          if (data != null) setAtsUsed(data as number);
        });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ATS analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  const estimateSal = async () => {
    if (!jd.trim() || jd.trim().length < 30) {
      toast.error(t("ws.needJd"));
      return;
    }
    if (isLocked) {
      setPaywall(true);
      return;
    }

    const hash = await hashSalaryInputs(job?.title ?? "", job?.company ?? "", jd.trim(), lang);
    const cached = getSalaryCache(hash);
    if (cached) {
      setSalary(cached);
      if (job)
        updateJob(job.id, {
          salaryMin: cached.min,
          salaryMax: cached.max,
          salaryCurrency: cached.currency,
          salaryPeriod: cached.period,
          salaryConfidence: cached.confidence,
          salarySource: cached.source,
        });
      toast.success(t("ws.salary.done"));
      return;
    }

    setEstimatingSalary(true);
    try {
      const result = await runEstimateSalary({
        data: { title: job?.title ?? "", company: job?.company ?? "", jobDescription: jd, lang },
      });
      setSalary(result);
      if (job)
        updateJob(job.id, {
          salaryMin: result.min,
          salaryMax: result.max,
          salaryCurrency: result.currency,
          salaryPeriod: result.period,
          salaryConfidence: result.confidence,
          salarySource: result.source,
        });
      setSalaryCache(hash, result);
      if (isFree && user) {
        const month = new Date().toISOString().slice(0, 7);
        supabase.rpc("increment_salary_count", { p_month: month }).then(({ data }) => {
          if (data != null) setSalaryUsed(data as number);
        });
      }
      toast.success(t("ws.salary.done"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Salary estimation failed");
    } finally {
      setEstimatingSalary(false);
    }
  };

  const generate = async () => {
    if (isLocked) {
      setPaywall(true);
      return;
    }
    if (!jd.trim() || jd.trim().length < 30) {
      toast.error(t("ws.needJd"));
      return;
    }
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
      setCandidateInfo({
        name: result.candidateName || "",
        email: result.candidateEmail || "",
        phone: result.candidatePhone || "",
        address: result.candidateAddress || "",
      });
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
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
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
                <Card title={t("ws.left.title")} data-tour="jd-section">
                  <Label className="text-xs font-medium text-muted-foreground">
                    {t("ws.jdLabel")}
                  </Label>
                  <Textarea
                    rows={10}
                    value={jd}
                    onChange={(e) => {
                      const val = e.target.value;
                      setJd(val);
                      if (job) {
                        updateJob(job.id, { description: val });
                      }
                    }}
                    placeholder={t("ws.jdPlaceholder")}
                    data-tour="jd-textarea"
                    className="mt-1.5 bg-background/50 focus:bg-background transition-all focus-visible:ring-2 focus-visible:ring-primary/40 shadow-inner"
                  />
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div data-tour="resume-dropzone">
                      <Dropzone
                        label={t("ws.uploadResume")}
                        hint={t("ws.dropHint")}
                        file={resume}
                        onFile={setResume}
                      />
                    </div>
                    <Dropzone
                      label={t("ws.uploadCL")}
                      hint={t("ws.dropHint")}
                      file={coverLetter}
                      onFile={setCoverLetter}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">{t("ws.fileTypes")}</p>
                </Card>

                <Card title={t("ws.intel.title")}>
                  {editingContact ? (
                    <div className="space-y-3">
                      <div className="grid gap-2">
                        <div>
                          <Label className="text-xs text-muted-foreground">Name</Label>
                          <Input
                            value={contactDraft.name}
                            onChange={(e) =>
                              setContactDraft((d) => ({ ...d, name: e.target.value }))
                            }
                            placeholder="e.g. Anna Becker"
                            className="mt-1 h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Email</Label>
                          <Input
                            type="email"
                            value={contactDraft.email}
                            onChange={(e) =>
                              setContactDraft((d) => ({ ...d, email: e.target.value }))
                            }
                            placeholder="e.g. hr@company.com"
                            className="mt-1 h-8 text-sm"
                          />
                        </div>
                        <div>
                          <Label className="text-xs text-muted-foreground">Phone</Label>
                          <Input
                            type="tel"
                            value={contactDraft.phone}
                            onChange={(e) =>
                              setContactDraft((d) => ({ ...d, phone: e.target.value }))
                            }
                            placeholder="e.g. +49 89 1234567"
                            className="mt-1 h-8 text-sm"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs"
                          onClick={() => setEditingContact(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          className="h-7 text-xs bg-primary text-primary-foreground hover:bg-primary-hover"
                          disabled={!contactDraft.email.trim() && !contactDraft.phone.trim()}
                          onClick={saveContact}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : job?.interviewerEmail || job?.interviewerPhone ? (
                    <div className="flex items-center gap-3 rounded-xl bg-primary-soft/50 p-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                        {(job?.interviewerName ?? "HR").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium uppercase tracking-wider text-primary">
                            {t("ws.intel.found")}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber/10 px-2 py-0.5 text-[10px] font-medium text-amber">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber" />
                            {t("ws.intel.status")}
                          </span>
                        </div>
                        {job?.interviewerName && (
                          <div className="mt-0.5 font-semibold text-foreground">
                            {job.interviewerName}
                          </div>
                        )}
                        {job?.interviewerRole && (
                          <div className="text-sm text-muted-foreground">{job.interviewerRole}</div>
                        )}
                        <div className="mt-1 flex flex-col gap-0.5">
                          {job?.interviewerEmail && (
                            <a
                              href={`mailto:${job.interviewerEmail}`}
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              {job.interviewerEmail}
                            </a>
                          )}
                          {job?.interviewerPhone && (
                            <a
                              href={`tel:${job.interviewerPhone.replace(/\s+/g, "")}`}
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              {job.interviewerPhone}
                            </a>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={openContactEdit}
                        className="shrink-0 rounded-lg p-2 text-muted-foreground hover:text-foreground hover:bg-muted"
                      >
                        <Pencil className="h-5 w-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-surface p-5 text-center">
                      <UserSearch className="h-6 w-6 text-muted-foreground/50" />
                      <p className="text-sm font-medium text-muted-foreground">
                        {t("ws.intel.notFound")}
                      </p>
                      <p className="text-xs text-muted-foreground/70">
                        {t("ws.intel.notFoundHint")}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-1 h-7 gap-1.5 text-xs"
                        onClick={openContactEdit}
                      >
                        <Plus className="h-3 w-3" /> Add contact
                      </Button>
                    </div>
                  )}
                </Card>

                <Card title={t("ws.ats.title")}>
                  {!ats && !analyzing ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface p-6 text-center">
                      <p className="text-sm text-muted-foreground">{t("ws.atsEmpty")}</p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Button
                          data-tour="run-ats-btn"
                          size="sm"
                          onClick={analyze}
                          disabled={!resume || !jd.trim()}
                          className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> {t("ws.runAts")}
                        </Button>
                        {import.meta.env.DEV && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleRunDebug}
                            disabled={!resume}
                            className="gap-1.5 text-xs border-dashed border-amber-500/50 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                          >
                            <Bug className="h-3.5 w-3.5" /> Inspect ATS Debug Log
                          </Button>
                        )}
                      </div>
                      {isFree && (
                        <p className="text-[11px] text-muted-foreground">
                          {trialDaysRemaining > 0
                            ? (lang === "DE"
                                ? `${Math.ceil(trialDaysRemaining)} Tage verbleibend in der Testphase`
                                : `${Math.ceil(trialDaysRemaining)} days remaining in free trial`)
                            : (lang === "DE" ? "Testphase abgelaufen" : "Trial expired")}
                        </p>
                      )}
                    </div>
                  ) : analyzing ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-surface p-8 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> {t("ws.atsAnalyzing")}
                    </div>
                  ) : ats ? (
                    <>
                      {/* Match Score Header with status indicator & animated progress bar matching index.tsx */}
                      <div className="rounded-xl border bg-surface p-4 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <RadialScore value={ats.score} />
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                    ats.score >= 80
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 ring-1 ring-emerald-200/60"
                                      : ats.score >= 60
                                        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 ring-1 ring-amber-300/60"
                                        : "bg-destructive/10 text-destructive ring-1 ring-destructive/20"
                                  }`}
                                >
                                  {ats.score >= 80
                                    ? t("ws.ats.strongMatch")
                                    : ats.score >= 60
                                      ? t("ws.ats.moderateMatch")
                                      : t("ws.ats.needsOptimization")}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {t("ws.ats.comparisonDesc")}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Animated progress bar matching index.tsx */}
                        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div
                            className="h-full bg-gradient-to-r from-primary via-[#f08434] to-amber-500 transition-all duration-1000"
                            style={{ width: `${Math.min(100, Math.max(0, ats.score))}%` }}
                          />
                        </div>
                      </div>

                      {/* Elevated Sub-cards Grid layout */}
                      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {/* Matched Keywords Sub-card */}
                        <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur p-5 shadow-xs space-y-3.5 relative overflow-hidden">
                          <div className="pointer-events-none absolute top-0 right-0 h-24 w-24 rounded-full bg-emerald-500/10 blur-xl" />
                          <div className="flex items-center justify-between relative z-10">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="h-4 w-4" />
                              </div>
                              <span className="text-xs font-bold text-foreground tracking-tight">
                                {t("ws.ats.matched")}
                              </span>
                            </div>
                            <span className="flex h-5 min-w-[22px] items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 text-xs font-black">
                              {ats.matched.length}
                            </span>
                          </div>

                          <div className="space-y-2 relative z-10">
                            {ats.matched.length === 0 ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {ats.matched.map((k) => {
                                  const isLong =
                                    k.length > 20 || (k.includes(" ") && k.length > 12);
                                  return isLong ? (
                                    <div
                                      key={k}
                                      className="w-full flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 text-xs font-medium text-emerald-900 dark:text-emerald-200 shadow-2xs"
                                    >
                                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                                      <span className="leading-relaxed">{k}</span>
                                    </div>
                                  ) : (
                                    <span
                                      key={k}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold shadow-2xs"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                                      {k}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Missing Keywords / Skill Gaps Sub-card */}
                        <div className="rounded-2xl border border-border/70 bg-card/90 backdrop-blur p-5 shadow-xs space-y-3.5 relative overflow-hidden">
                          <div className="pointer-events-none absolute top-0 right-0 h-24 w-24 rounded-full bg-amber-500/10 blur-xl" />
                          <div className="flex items-center justify-between relative z-10">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <SearchAlert className="h-4 w-4" />
                              </div>
                              <span className="text-xs font-bold text-foreground tracking-tight">
                                {t("ws.ats.missing")}
                              </span>
                            </div>
                            <span className="flex h-5 min-w-[22px] items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-2 text-xs font-black">
                              {ats.missing.length}
                            </span>
                          </div>

                          <div className="space-y-2 relative z-10">
                            {ats.missing.length === 0 ? (
                              <span className="text-xs text-muted-foreground">—</span>
                            ) : (
                              <div className="flex flex-wrap gap-2">
                                {ats.missing.map((k) => {
                                  const isLong =
                                    k.length > 20 || (k.includes(" ") && k.length > 12);
                                  return isLong ? (
                                    <div
                                      key={k}
                                      className="w-full flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs font-medium text-amber-900 dark:text-amber-200 shadow-2xs"
                                    >
                                      <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                                      <span className="leading-relaxed">{k}</span>
                                    </div>
                                  ) : (
                                    <span
                                      key={k}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-xs font-semibold shadow-2xs"
                                    >
                                      <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                      {k}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {ats.missing.length > 0 && (
                        <div className="mt-4 p-3.5 rounded-2xl bg-card/80 backdrop-blur border border-border/70 shadow-2xs flex items-center gap-3 text-xs text-muted-foreground font-medium">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary shadow-2xs">
                            <Info className="h-4 w-4 text-primary" />
                          </div>
                          <p className="leading-relaxed">
                            <span className="font-bold text-foreground">{t("ws.ats.proTip")}</span>{" "}
                            {t("ws.ats.proTipText")}
                          </p>
                        </div>
                      )}

                      {ats.summary && (
                        <div className="mt-4 rounded-xl border bg-surface p-3.5 space-y-1.5">
                          <p className="text-xs font-bold text-foreground">
                            {t("ws.ats.profileOverview")}
                          </p>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {ats.summary}
                          </p>
                        </div>
                      )}
                      {(loadingCourses || courseRecs.length > 0) && (
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground/80">
                            <BookOpen className="h-3.5 w-3.5 text-primary" /> {t("ws.ats.courses")}
                          </div>
                          {loadingCourses ? (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground p-3 rounded-lg border bg-surface">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />{" "}
                              {t("ws.ats.coursesLoading")}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {courseRecs.map((rec) => (
                                <div
                                  key={rec.skill}
                                  className="rounded-xl border border-border bg-surface p-3 space-y-1.5"
                                >
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-semibold text-foreground">
                                      {rec.skill}
                                    </span>
                                    {rec.certName && (
                                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                        {rec.certName}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {rec.platforms.map((platform) => (
                                      <a
                                        key={platform}
                                        href={buildCourseUrl(platform, rec.searchQuery)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-xs text-foreground/70 hover:border-primary hover:text-primary transition-colors shadow-xs"
                                      >
                                        {platform} <ExternalLink className="h-2.5 w-2.5" />
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="mt-4 flex items-center justify-end gap-2">
                        {import.meta.env.DEV && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleRunDebug}
                            disabled={!resume}
                            className="gap-1.5 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                          >
                            <Bug className="h-3.5 w-3.5" /> Inspect Debug Log
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={analyze}
                          disabled={analyzing}
                          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <Wand2 className="h-3.5 w-3.5" /> {t("ws.atsRecalc")}
                        </Button>
                      </div>
                    </>
                  ) : null}
                </Card>

                <Card title={t("ws.salary.title")}>
                  {!salary && !estimatingSalary ? (
                    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-surface p-6 text-center">
                      <p className="text-sm text-muted-foreground">{t("ws.salary.empty")}</p>
                      <Button
                        size="sm"
                        onClick={estimateSal}
                        disabled={!jd.trim()}
                        className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                      >
                        <TrendingUp className="h-3.5 w-3.5" /> {t("ws.salary.estimate")}
                      </Button>
                      {isFree && (
                        <p className="text-[11px] text-muted-foreground">
                          {trialDaysRemaining > 0
                            ? (lang === "DE"
                                ? `${Math.ceil(trialDaysRemaining)} Tage verbleibend in der Testphase`
                                : `${Math.ceil(trialDaysRemaining)} days remaining in free trial`)
                            : (lang === "DE" ? "Testphase abgelaufen" : "Trial expired")}
                        </p>
                      )}
                    </div>
                  ) : estimatingSalary ? (
                    <div className="flex items-center justify-center gap-2 rounded-xl bg-surface p-8 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> {t("ws.salary.estimating")}
                    </div>
                  ) : salary ? (
                    <>
                      {/* Salary range */}
                      <div className="rounded-xl bg-surface p-4 text-center">
                        <div className="text-2xl font-bold tracking-tight text-foreground">
                          {formatSalaryRange(salary.min, salary.max)}
                        </div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {salary.period === "month" ? t("ws.salary.month") : t("ws.salary.year")}
                        </div>
                        {salary.entgeltatlas && (
                          <div className="mt-1.5 text-xs text-muted-foreground">
                            {t("ws.salary.median")}:{" "}
                            <span className="font-semibold text-foreground">
                              {
                                formatSalaryRange(
                                  salary.entgeltatlas.median,
                                  salary.entgeltatlas.median,
                                ).split(" – ")[0]
                              }
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Insight note — combines source, matched profession, and factors */}
                      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                        {salary.source === "jd" && t("ws.salary.noteJd")}
                        {salary.source === "entgeltatlas" && (
                          <>
                            {t("ws.salary.noteEntgeltatlas")}
                            {salary.entgeltatlas?.beruf && <> {salary.entgeltatlas.beruf}</>}
                            {salary.factors.length > 0 && <> {salary.factors.join(", ")}</>}
                          </>
                        )}
                        {salary.source === "ai" && (
                          <>
                            {t("ws.salary.noteAi")}
                            {salary.factors.length > 0 && <> {salary.factors.join(", ")}</>}
                          </>
                        )}
                      </p>

                      <div className="mt-3 flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground">
                          {t("ws.salary.confidence")}
                        </span>
                        <span
                          className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide ${
                            salary.confidence === "high"
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : salary.confidence === "medium"
                                ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                                : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                          }`}
                        >
                          {salary.confidence === "high"
                            ? t("ws.salary.confidenceHigh")
                            : salary.confidence === "medium"
                              ? t("ws.salary.confidenceMedium")
                              : t("ws.salary.confidenceLow")}
                        </span>
                      </div>

                      {/* Salary Feedback Survey */}
                      <div className="mt-5 border-t border-border/50 pt-5">
                        {!salaryFeedback ? (
                          <div className="space-y-3">
                            <p className="text-xs text-center text-muted-foreground">
                              Does this estimate match your expectations?
                            </p>
                            <div className="flex items-center justify-center gap-3">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSalaryFeedback("match");
                                  if (job) updateJob(job.id, { salaryFeedback: "match" });
                                  toast.success("Thank you for your feedback!");
                                }}
                                className="h-8 px-3.5 text-xs text-foreground/80 hover:text-foreground gap-1.5 shadow-xs"
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                                Match or Higher
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSalaryFeedback("lower");
                                  if (job) updateJob(job.id, { salaryFeedback: "lower" });
                                  toast.success("Thank you for your feedback!");
                                }}
                                className="h-8 px-3.5 text-xs text-foreground/80 hover:text-foreground gap-1.5 shadow-xs"
                              >
                                <ThumbsDown className="h-3.5 w-3.5" />
                                Lower
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground p-3 rounded-lg bg-surface border border-border/50 shadow-xs">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            Thank you for your feedback!
                          </div>
                        )}
                      </div>
                    </>
                  ) : null}
                </Card>
              </div>

              {/* RIGHT */}
              <div className="space-y-4 sticky top-24 self-start">
                <Card title={t("ws.right.title")}>
                  <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
                    <TabsList className="grid w-full grid-cols-4 gap-1">
                      <TabsTrigger value="din" className="truncate px-2 text-xs sm:text-sm">
                        {t("ws.mode.din")}
                      </TabsTrigger>
                      <TabsTrigger value="modern" className="truncate px-2 text-xs sm:text-sm">
                        {t("ws.mode.modern")}
                      </TabsTrigger>
                      <TabsTrigger value="match" className="truncate px-2 text-xs sm:text-sm">
                        {t("ws.mode.match")}
                      </TabsTrigger>
                      <TabsTrigger value="story" className="truncate px-2 text-xs sm:text-sm">
                        Story
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>

                  <Button
                    data-tour="generate-cl-btn"
                    onClick={generate}
                    disabled={generating}
                    size="lg"
                    className="mt-4 w-full gap-2 bg-primary text-primary-foreground hover:bg-primary-hover"
                  >
                    {isLocked ? (
                      <Lock className="h-4 w-4" />
                    ) : generating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {isLocked ? (lang === "DE" ? "Premium-Funktion - Jetzt upgraden" : "Premium Feature - Upgrade to Generate") : t("ws.generate")}
                  </Button>

                  <div className="relative mt-4">
                    {letter ? (
                      <Textarea
                        value={letter}
                        onChange={(e) => setLetter(e.target.value)}
                        spellCheck
                        className="min-h-[420px] max-h-[480px] resize-y rounded-xl border bg-surface p-6 font-mono text-[13px] leading-relaxed text-foreground focus-visible:ring-1 focus-visible:ring-primary"
                        placeholder={t("ws.letterEmpty")}
                        readOnly={isLocked}
                      />
                    ) : (
                      <div className="max-h-[480px] min-h-[420px] overflow-y-auto rounded-xl border bg-surface p-6 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-foreground">
                        <span className="text-muted-foreground font-sans">
                          {t("ws.letterEmpty")}
                        </span>
                      </div>
                    )}
                    {isLocked && letter && (
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 rounded-b-xl bg-gradient-to-t from-card via-card/95 to-transparent">
                        <div className="pointer-events-auto absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4">
                          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary">
                            <Lock className="h-3 w-3" /> {t("ws.locked")}
                          </div>
                          <Button
                            size="sm"
                            onClick={() => setPaywall(true)}
                            className="bg-primary text-primary-foreground hover:bg-primary-hover"
                          >
                            {t("usage.upgrade")}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  {letter && !isLocked && (
                    <p className="mt-2 text-[11px] text-muted-foreground">{t("ws.editHint")}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => {
                        navigator.clipboard.writeText(letter);
                        toast.success(t("common.copied"));
                      }}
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
                        if (isLocked) {
                          setPaywall(true);
                          return;
                        }
                        try {
                          downloadCoverLetterPdf({
                            letter,
                            applicantName: candidateInfo?.name || user?.fullName,
                            applicantEmail: candidateInfo?.email || user?.email,
                            applicantPhone: candidateInfo?.phone || user?.profile?.phone,
                            applicantAddress: candidateInfo?.address || user?.profile?.addressLine,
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
                      {isLocked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      {t("ws.download")}
                    </Button>
                    <div className="ml-auto flex flex-1 gap-2 min-w-[240px]">
                      <Input
                        placeholder={t("ws.refine")}
                        value={refine}
                        onChange={(e) => setRefine(e.target.value)}
                        className="h-9"
                      />
                      <Button
                        size="sm"
                        className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
                        onClick={generate}
                        disabled={generating}
                      >
                        <Wand2 className="h-3.5 w-3.5" /> {t("ws.refineBtn")}
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="translator">
            {isLocked ? (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-surface py-20 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
                  <Lock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {lang === "DE" ? "CV-Übersetzer ist eine Premium-Funktion" : "CV Translator is a Premium feature"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {lang === "DE" ? "Kaufen Sie Premium, um Ihren Lebenslauf in deutsche DIN-Standards zu übersetzen." : "Upgrade to Premium to translate and reformat your CV into German DIN standards."}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setPaywall(true)}
                  className="bg-primary text-primary-foreground hover:bg-primary-hover"
                >
                  {t("usage.upgrade")}
                </Button>
              </div>
            ) : (
              <CVTranslatorWorkspace />
            )}
          </TabsContent>
        </Tabs>
      </div>

      <PaywallModal open={paywall} onOpenChange={setPaywall} />

      {showDebugModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-2xl bg-card border border-border p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Bug className="h-5 w-5 text-amber-500" />
                <h2 className="text-base font-bold text-foreground">
                  ATS Production Telemetry & Debug Log
                </h2>
              </div>
              <button
                onClick={() => setShowDebugModal(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {debugLoading ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground font-medium">
                  Running live serverless PDF diagnostics...
                </p>
              </div>
            ) : debugData ? (
              <div className="space-y-4 text-xs font-mono">
                {/* File Meta */}
                <div className="rounded-xl border bg-surface p-3 space-y-1">
                  <span className="font-bold text-foreground">1. Uploaded File Metadata</span>
                  <div className="grid grid-cols-2 gap-2 text-muted-foreground pt-1">
                    <div>
                      Filename:{" "}
                      <span className="text-foreground font-semibold">
                        {debugData.fileMeta.name}
                      </span>
                    </div>
                    <div>
                      MIME Type:{" "}
                      <span className="text-foreground font-semibold">
                        {debugData.fileMeta.mimeType}
                      </span>
                    </div>
                    <div>
                      Byte Size:{" "}
                      <span className="text-foreground font-semibold">
                        {debugData.fileMeta.byteSize} bytes
                      </span>
                    </div>
                    <div>
                      Base64 Length:{" "}
                      <span className="text-foreground font-semibold">
                        {debugData.fileMeta.base64Length} chars
                      </span>
                    </div>
                  </div>
                </div>

                {/* PDF Parse Result */}
                <div
                  className={`rounded-xl border p-3 space-y-1 ${debugData.pdfParseResult.status === "success" ? "bg-emerald-500/10 border-emerald-500/30" : "bg-amber-500/10 border-amber-500/30"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">
                      2. Production `unpdf` Text Extraction
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${debugData.pdfParseResult.status === "success" ? "bg-emerald-500 text-white" : "bg-amber-500 text-white"}`}
                    >
                      {debugData.pdfParseResult.status}
                    </span>
                  </div>
                  {debugData.pdfParseResult.error && (
                    <p className="text-destructive font-sans text-xs pt-1">
                      Error: {debugData.pdfParseResult.error}
                    </p>
                  )}
                  <p className="text-muted-foreground pt-1">
                    Extracted Text Length:{" "}
                    <span className="font-bold text-foreground">
                      {debugData.pdfParseResult.textLength} characters
                    </span>
                  </p>
                  {debugData.pdfParseResult.sample && (
                    <div className="mt-2 rounded bg-background/80 p-2 text-[11px] max-h-24 overflow-y-auto whitespace-pre-wrap text-foreground/80 border">
                      {debugData.pdfParseResult.sample}...
                    </div>
                  )}
                </div>

                {/* Fallback Result */}
                <div className="rounded-xl border bg-surface p-3 space-y-1">
                  <span className="font-bold text-foreground">
                    3. Serverless Fallback Extractor
                  </span>
                  <p className="text-muted-foreground">
                    Extracted Text Length:{" "}
                    <span className="font-bold text-foreground">
                      {debugData.fallbackResult.textLength} characters
                    </span>
                  </p>
                  {debugData.fallbackResult.sample && (
                    <div className="mt-2 rounded bg-background p-2 text-[11px] max-h-24 overflow-y-auto whitespace-pre-wrap text-foreground/80 border">
                      {debugData.fallbackResult.sample}...
                    </div>
                  )}
                </div>

                {/* Quality Check */}
                <div
                  className={`rounded-xl border p-3 space-y-1 ${debugData.qualityCheckPassed ? "bg-emerald-500/10 border-emerald-500/30" : "bg-red-500/10 border-red-500/30"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">3.5 Text Quality Validation</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${debugData.qualityCheckPassed ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}
                    >
                      {debugData.qualityCheckPassed ? "PASSED" : "FAILED → Using Gemini Native PDF"}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-[11px]">
                    {debugData.qualityCheckPassed
                      ? "Extracted text passed quality checks (real words ratio, no PDF noise). Sending text to Mistral AI."
                      : "Extracted text failed quality checks (too much PDF metadata/XML noise). Falling back to Gemini native PDF reading — Gemini reads the raw PDF file directly without text extraction."}
                  </p>
                </div>

                {/* Provider & AI Execution */}
                <div className="rounded-xl border bg-surface p-3 space-y-2">
                  <span className="font-bold text-foreground">
                    4. AI Provider & Prompt Telemetry
                  </span>
                  <div className="text-muted-foreground">
                    Selected Text Length:{" "}
                    <span className="font-bold text-foreground">
                      {debugData.selectedTextLength} characters
                    </span>
                  </div>
                  <div className="text-muted-foreground">
                    Active Provider Used:{" "}
                    <span className="font-bold text-primary">{debugData.providerUsed}</span>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-semibold">
                      User Prompt Snippet Sent to AI:
                    </p>
                    <div className="mt-1 rounded bg-background p-2 text-[11px] max-h-28 overflow-y-auto whitespace-pre-wrap text-foreground/80 border">
                      {debugData.promptSent.userSnippet}
                    </div>
                  </div>
                </div>

                {/* Raw AI Response */}
                <div className="rounded-xl border bg-surface p-3 space-y-2">
                  <span className="font-bold text-foreground">5. Raw Unparsed AI Output</span>
                  <div className="rounded bg-background p-2 text-[11px] max-h-36 overflow-y-auto whitespace-pre-wrap text-foreground/90 font-mono border">
                    {debugData.rawAiResponse || "<empty response>"}
                  </div>
                  {debugData.parsedResult && (
                    <div className="mt-2 pt-2 border-t text-muted-foreground">
                      Parsed Score:{" "}
                      <span className="font-bold text-foreground">
                        {debugData.parsedResult.score}%
                      </span>{" "}
                      | Matched: {debugData.parsedResult.matched.length} | Missing:{" "}
                      {debugData.parsedResult.missing.length}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={() => setShowDebugModal(false)}>
                Close Inspector
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Card({
  title,
  children,
  icon,
  "data-tour": dataTour,
}: {
  title: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  "data-tour"?: string;
}) {
  return (
    <div
      className="rounded-2xl border border-white/20 dark:border-white/5 bg-card/60 dark:bg-card/40 backdrop-blur-xl p-5 shadow-lg transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5"
      data-tour={dataTour}
    >
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function Dropzone({
  label,
  hint,
  file,
  onFile,
}: {
  label: string;
  hint: string;
  file: UploadedFile | null;
  onFile: (f: UploadedFile | null) => void;
}) {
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
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          ) : file ? (
            <FileText className="h-4 w-4 text-primary" />
          ) : (
            <Upload className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
          )}
        </div>
        <div className="text-xs font-semibold text-foreground">{label}</div>
        <div className="text-[11px] text-muted-foreground line-clamp-1 max-w-[180px]">
          {file?.name ?? hint}
        </div>
      </label>
      {file && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            onFile(null);
          }}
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
          cx="50"
          cy="50"
          r={r}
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
