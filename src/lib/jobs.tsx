import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type JobStatus = "Wishlist" | "Applied" | "Interviewing" | "Offers" | "Rejected";

export type Job = {
  id: string;
  company: string;
  title: string;
  url?: string;
  description?: string;
  status: JobStatus;
  atsScore: number;
  interviewerName?: string;
  interviewerRole?: string;
  interviewerEmail?: string;
  interviewerPhone?: string;
  interviewerProfileUrl?: string; // LinkedIn / Xing / other public profile
  interviewMeetingUrl?: string; // Teams / Zoom / Meet link for the interview
  interviewInviteEmail?: string; // pasted email content of the invitation
  interviewAt?: string; // ISO datetime string of the scheduled interview
  appliedAt?: string;  // ISO date string set when the card is first moved to Applied
};

const SEED: Job[] = [
  {
    id: "1",
    company: "Siemens",
    title: "Senior Data Engineer (m/w/d)",
    status: "Interviewing",
    atsScore: 87,
    interviewerName: "Dr. Martin Schmidt",
    interviewerRole: "Lead Data Engineer",
    description: "We are looking for a Senior Data Engineer with strong experience in Python, Spark, Azure and dbt to join our Munich team.",
  },
  {
    id: "2",
    company: "N26",
    title: "Product Designer",
    status: "Applied",
    atsScore: 72,
    interviewerName: "Anna Becker",
    interviewerRole: "Design Manager",
    description: "Join our Berlin design team to craft the next generation of mobile banking. Figma, design systems, qualitative research.",
  },
  {
    id: "3",
    company: "Zalando",
    title: "Backend Software Engineer",
    status: "Wishlist",
    atsScore: 64,
    description: "Kotlin, AWS, microservices. Build the platform powering Europe's largest fashion marketplace.",
  },
];

function genId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function readStoredJobs(): Job[] {
  if (typeof window === "undefined") return SEED;
  const raw = localStorage.getItem("fa.jobs");
  if (!raw) return SEED;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED;
  } catch {
    return SEED;
  }
}

const Ctx = createContext<{
  jobs: Job[];
  addJob: (j: Omit<Job, "id" | "atsScore" | "status"> & { status?: JobStatus }) => Job;
  updateJob: (id: string, patch: Partial<Job>) => void;
  removeJob: (id: string) => void;
}>({ jobs: [], addJob: () => ({} as Job), updateJob: () => {}, removeJob: () => {} });

export function JobsProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>(readStoredJobs);
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("fa.jobs", JSON.stringify(jobs));
  }, [jobs]);

  return (
    <Ctx.Provider
      value={{
        jobs,
        addJob: (j) => {
          const newJob: Job = {
            id: genId(),
            atsScore: Math.floor(50 + Math.random() * 45),
            status: j.status || "Wishlist",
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
          return newJob;
        },
        updateJob: (id, patch) => setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...patch } : j))),
        removeJob: (id) => setJobs((prev) => prev.filter((j) => j.id !== id)),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useJobs = () => useContext(Ctx);

export const FREE_LIMIT = 3;
