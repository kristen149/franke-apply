import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

export type JobStatus = "Wishlist" | "Applied" | "Interviewing" | "Offers" | "Rejected";

export type Job = {
  id: string;
  company: string;
  title: string;
  url?: string;
  description?: string;
  status: JobStatus;
  atsScore?: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: "year" | "month";
  salaryConfidence?: "low" | "medium" | "high";
  salarySource?: "jd" | "entgeltatlas" | "ai";
  salaryFeedback?: "match" | "lower";
  interviewerName?: string;
  interviewerRole?: string;
  interviewerEmail?: string;
  interviewerPhone?: string;
  interviewerProfileUrl?: string;
  interviewMeetingUrl?: string;
  interviewInviteEmail?: string;
  interviewAt?: string;
  appliedAt?: string;
};

// ── camelCase ↔ snake_case ───────────────────────────────────

const FIELD_MAP: Record<string, string> = {
  company: "company",
  title: "title",
  url: "url",
  description: "description",
  status: "status",
  atsScore: "ats_score",
  salaryMin: "salary_min",
  salaryMax: "salary_max",
  salaryCurrency: "salary_currency",
  salaryPeriod: "salary_period",
  salaryConfidence: "salary_confidence",
  salarySource: "salary_source",
  salaryFeedback: "salary_feedback",
  interviewerName: "interviewer_name",
  interviewerRole: "interviewer_role",
  interviewerEmail: "interviewer_email",
  interviewerPhone: "interviewer_phone",
  interviewerProfileUrl: "interviewer_profile_url",
  interviewMeetingUrl: "interview_meeting_url",
  interviewInviteEmail: "interview_invite_email",
  interviewAt: "interview_at",
  appliedAt: "applied_at",
};

// Only serialises keys that are present in the patch (undefined → null, absent → omitted).
function patchToDb(patch: Partial<Job>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [camel, snake] of Object.entries(FIELD_MAP)) {
    if (camel in patch) row[snake] = (patch as Record<string, unknown>)[camel] ?? null;
  }
  return row;
}

function jobToDb(job: Job, userId: string): Record<string, unknown> {
  return { id: job.id, user_id: userId, ...patchToDb(job) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function dbToJob(row: any): Job {
  return {
    id: row.id,
    company: row.company ?? "",
    title: row.title ?? "",
    url: row.url ?? undefined,
    description: row.description ?? undefined,
    status: (row.status as JobStatus) ?? "Wishlist",
    atsScore: row.ats_score ?? undefined,
    salaryMin: row.salary_min ?? undefined,
    salaryMax: row.salary_max ?? undefined,
    salaryCurrency: row.salary_currency ?? undefined,
    salaryPeriod: row.salary_period ?? undefined,
    salaryConfidence: row.salary_confidence ?? undefined,
    salarySource: row.salary_source ?? undefined,
    salaryFeedback: row.salary_feedback ?? undefined,
    interviewerName: row.interviewer_name ?? undefined,
    interviewerRole: row.interviewer_role ?? undefined,
    interviewerEmail: row.interviewer_email ?? undefined,
    interviewerPhone: row.interviewer_phone ?? undefined,
    interviewerProfileUrl: row.interviewer_profile_url ?? undefined,
    interviewMeetingUrl: row.interview_meeting_url ?? undefined,
    interviewInviteEmail: row.interview_invite_email ?? undefined,
    interviewAt: row.interview_at ?? undefined,
    appliedAt: row.applied_at ?? undefined,
  };
}

function genId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// ── Context ──────────────────────────────────────────────────

const Ctx = createContext<{
  jobs: Job[];
  loading: boolean;
  addJob: (j: Omit<Job, "id" | "atsScore" | "status"> & { status?: JobStatus }) => Job;
  updateJob: (id: string, patch: Partial<Job>) => void;
  removeJob: (id: string) => void;
}>({
  jobs: [],
  loading: false,
  addJob: () => ({}) as Job,
  updateJob: () => {},
  removeJob: () => {},
});

const SAMPLE_JOBS: Omit<Job, "id">[] = [
  {
    company: "Siemens Digital Tech GmbH",
    title: "Senior Fullstack Developer (React & TypeScript)",
    url: "https://jobs.siemens.com/fullstack-developer-berlin",
    status: "Applied",
    atsScore: 85,
    salaryMin: 78000,
    salaryMax: 95000,
    salaryCurrency: "EUR",
    salaryPeriod: "year",
    salaryConfidence: "high",
    salarySource: "entgeltatlas",
    interviewerName: "Hiring Team",
    interviewerRole: "Talent Acquisition Manager",
    interviewerEmail: "recruiting@company-demo.com",
    interviewerPhone: "+49 30 00000000",
    interviewerProfileUrl: "https://linkedin.com",
    description: `Wir suchen einen erfahrenen Senior Fullstack Developer (m/w/d) für unser Digital Hub Team in Berlin.

Anforderungen & Qualifikationen:
- 4+ Jahre Erfahrung mit React, TypeScript, Node.js und GraphQL
- Fundierte Kenntnisse in modernem CSS, TailWind, state management und Web performance
- Erfahrung mit Cloud-Architekturen (AWS / Azure) und CI/CD-Pipelines
- Fließend Deutsch und Englisch in Wort und Schrift`,
    appliedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    company: "SAP SE",
    title: "Senior Product Manager / AI Solutions",
    url: "https://jobs.sap.com/product-manager-walldorf",
    status: "Wishlist",
    atsScore: 78,
    salaryMin: 85000,
    salaryMax: 110000,
    salaryCurrency: "EUR",
    salaryPeriod: "year",
    salaryConfidence: "high",
    salarySource: "entgeltatlas",
    description: `Wir suchen einen Senior Product Manager (m/w/d) zur Leitung unserer KI-gestützten Unternehmenslösungen in Walldorf.

Anforderungen & Qualifikationen:
- 5+ Jahre Erfahrung im Product Management für B2B SaaS-Lösungen
- Starke Kenntnisse in künstlicher Intelligenz, Machine Learning und Datenanalyse
- Erfahrung mit agilem Produktmanagement, Roadmap-Planung und Stakeholder Management
- Fließend Deutsch und Englisch`,
  },
];

export function JobsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch jobs from Supabase whenever the authenticated user changes.
  useEffect(() => {
    if (!user) {
      setJobs([]);
      return;
    }
    setLoading(true);
    supabase
      .from("jobs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(async ({ data, error }) => {
        try {
          if (!error && data) {
            if (data.length === 0) {
              const seeded: Job[] = [];
              for (const sample of SAMPLE_JOBS) {
                const id = genId();
                const newJob: Job = { id, ...sample };
                seeded.push(newJob);
                await supabase.from("jobs").insert(jobToDb(newJob, user.id));
              }
              setJobs(seeded);
            } else {
              setJobs(data.map(dbToJob));
            }
          }
        } finally {
          setLoading(false);
        }
      });
  }, [user?.id]);

  // Optimistic add: update UI immediately, persist in background.
  const addJob = useCallback(
    (j: Omit<Job, "id" | "atsScore" | "status"> & { status?: JobStatus }): Job => {
      const newJob: Job = {
        id: genId(),
        atsScore: undefined,
        status: j.status ?? "Wishlist",
        company: j.company,
        title: j.title,
        url: j.url,
        description: j.description,
        interviewerName: j.interviewerName,
        interviewerRole: j.interviewerRole,
        interviewerEmail: j.interviewerEmail,
        interviewerPhone: j.interviewerPhone,
        interviewerProfileUrl: j.interviewerProfileUrl,
        interviewMeetingUrl: j.interviewMeetingUrl,
        interviewInviteEmail: j.interviewInviteEmail,
        interviewAt: j.interviewAt,
      };
      setJobs((prev) => [newJob, ...prev]);
      if (user) {
        supabase
          .from("jobs")
          .insert(jobToDb(newJob, user.id))
          .then(({ error }) => {
            if (error) console.error("Failed to save job:", error.message);
          });
      }
      return newJob;
    },
    [user],
  );

  // Optimistic update: mirror patch to local state, then sync to Supabase.
  const updateJob = useCallback(
    (id: string, patch: Partial<Job>) => {
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j)));
      if (user) {
        supabase
          .from("jobs")
          .update(patchToDb(patch))
          .eq("id", id)
          .eq("user_id", user.id)
          .then(({ error }) => {
            if (error) console.error("Failed to update job:", error.message);
          });
      }
    },
    [user],
  );

  // Optimistic remove: hide immediately, delete from Supabase in background.
  const removeJob = useCallback(
    (id: string) => {
      setJobs((prev) => prev.filter((j) => j.id !== id));
      if (user) {
        supabase
          .from("jobs")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id)
          .then(({ error }) => {
            if (error) console.error("Failed to delete job:", error.message);
          });
      }
    },
    [user],
  );

  return (
    <Ctx.Provider value={{ jobs, loading, addJob, updateJob, removeJob }}>{children}</Ctx.Provider>
  );
}

export const useJobs = () => useContext(Ctx);

// Base free-plan limit. +1 bonus granted on first community post (see workstation.tsx).
export const ATS_FREE_LIMIT = 3;
