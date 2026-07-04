import { createServerFn } from "@tanstack/react-start";

export type SuggestedJob = {
  company: string;
  title: string;
  url: string;
  description: string;
  source: "ba" | "arbeitnow" | "company";
  location?: string;
  baRefnr?: string;
  postedAt?: string; // ISO date string
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

// ─── HTML utilities ───────────────────────────────────────────────────────────

function htmlDecode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return htmlDecode(
    html
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function companyFromHost(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const atsSuffixes = [
      "greenhouse.io",
      "lever.co",
      "ashbyhq.com",
      "personio.de",
      "personio.com",
      "workable.com",
      "breezy.hr",
      "recruitee.com",
      "join.com",
      "smartrecruiters.com",
      "myworkdayjobs.com",
      "softgarden.io",
      "erecruiter.net",
    ];
    for (const sfx of atsSuffixes) {
      if (host.endsWith(`.${sfx}`) || host === sfx) {
        const sub = host.replace(`.${sfx}`, "");
        if (sub && !["jobs", "boards", "careers", "apply", "talent", "hire"].includes(sub)) {
          return sub.charAt(0).toUpperCase() + sub.slice(1).replace(/-/g, " ");
        }
        return "";
      }
    }
    const parts = host.split(".");
    if (parts.length >= 3 && ["jobs", "careers", "apply", "work", "talent"].includes(parts[0])) {
      return parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
    }
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  } catch {
    return "";
  }
}

function splitTitleCompany(raw: string): { title: string; companyFromTitle: string } {
  const t = raw
    .replace(
      /\s*[-|·–—]\s*(Stellenwerk|Stellenanzeigen|StepStone|Stepstone|Indeed|Xing|Glassdoor|Greenhouse|Lever).*$/i,
      "",
    )
    .trim();
  const atMatch = t.match(/^(.*?)\s+(?:at|bei|@)\s+(.+)$/i);
  if (atMatch) return { title: atMatch[1].trim(), companyFromTitle: atMatch[2].trim() };
  const parts = t.split(/\s*\|\s*/);
  if (parts.length >= 2)
    return { title: parts[0].trim(), companyFromTitle: parts[parts.length - 1].trim() };
  return { title: t, companyFromTitle: "" };
}

// ─── Bundesagentur für Arbeit API ─────────────────────────────────────────────
// Public OAuth endpoint — no credentials needed. BA's own apps use this flow.
// The static key "jobboerse-jobsuche" is kept as fallback in case OAuth is down.

type BAJobRaw = {
  refnr: string;
  titel?: string;
  arbeitgeber?: string;
  arbeitsort?: { ort?: string };
  externeUrl?: string | null;
  aktuelleVeroeffentlichungsdatum?: string;
  modifikationsTimestamp?: number;
};

async function getBAToken(): Promise<string> {
  try {
    const res = await fetch("https://rest.arbeitsagentur.de/oauth/getunrestricted", {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    if (res.ok) {
      const d = (await res.json()) as { access_token?: string };
      if (d.access_token) return d.access_token;
    }
  } catch {
    /* fall through */
  }
  return "jobboerse-jobsuche";
}

async function fetchBAJobs(role: string, location: string): Promise<BAJobRaw[]> {
  const qs = new URLSearchParams({ was: role, size: "100" });
  if (location) qs.set("wo", location);
  const token = await getBAToken();
  const authHeaders: Record<string, string> =
    token === "jobboerse-jobsuche"
      ? { "X-API-Key": "jobboerse-jobsuche" }
      : { Authorization: `Bearer ${token}` };

  for (const ver of ["v4", "v3"] as const) {
    try {
      const res = await fetch(
        `https://rest.arbeitsagentur.de/jobboerse/jobsuche-service/pc/${ver}/jobs?${qs}`,
        { headers: { ...authHeaders, Accept: "application/json", "User-Agent": UA } },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as { stellenangebote?: BAJobRaw[] };
      const jobs = Array.isArray(data.stellenangebote) ? data.stellenangebote : [];
      if (jobs.length > 0) return jobs;
    } catch {
      /* try next version */
    }
  }
  return [];
}

function baToSuggested(job: BAJobRaw, source: SuggestedJob["source"]): SuggestedJob {
  const url =
    job.externeUrl?.trim() || `https://www.arbeitsagentur.de/jobsuche/jobdetail/${job.refnr}`;
  const postedAt = job.aktuelleVeroeffentlichungsdatum
    ? new Date(job.aktuelleVeroeffentlichungsdatum).toISOString()
    : job.modifikationsTimestamp
      ? new Date(job.modifikationsTimestamp).toISOString()
      : undefined;
  return {
    company: job.arbeitgeber || "",
    title: job.titel || "Position",
    url,
    description: "",
    source,
    baRefnr: job.refnr,
    ...(job.arbeitsort?.ort ? { location: job.arbeitsort.ort } : {}),
    ...(postedAt ? { postedAt } : {}),
  };
}

// ─── Arbeitnow API (free European jobs — no auth, works from datacenter IPs) ──

type ArbeitnowJob = {
  title: string;
  company_name: string;
  url: string;
  description?: string;
  location?: string;
  created_at?: number; // Unix timestamp (seconds)
};

async function fetchArbeitnowJobs(role: string, location: string): Promise<SuggestedJob[]> {
  const qs = new URLSearchParams({ search: role });
  if (location) qs.set("location", location);
  try {
    const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?${qs}`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: ArbeitnowJob[] };
    if (!Array.isArray(data.data)) return [];
    return data.data.slice(0, 50).map((j) => ({
      company: j.company_name,
      title: j.title,
      url: j.url,
      description: j.description ? stripTags(j.description).slice(0, 200) : "",
      source: "arbeitnow" as const,
      ...(j.location ? { location: j.location } : {}),
      ...(j.created_at ? { postedAt: new Date(j.created_at * 1000).toISOString() } : {}),
    }));
  } catch {
    return [];
  }
}

// ─── Remotive API (curated remote jobs from named companies) ─────────────────

type RemotiveJob = {
  url: string;
  title: string;
  company_name: string;
  candidate_required_location?: string;
  description?: string;
  publication_date?: string; // ISO date string
};

async function fetchRemotiveJobs(role: string): Promise<SuggestedJob[]> {
  try {
    const res = await fetch(
      `https://remotive.com/api/remote-jobs?${new URLSearchParams({ search: role, limit: "50" })}`,
      { headers: { "User-Agent": UA, Accept: "application/json" } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { jobs?: RemotiveJob[] };
    if (!Array.isArray(data.jobs)) return [];
    return data.jobs.slice(0, 20).map((j) => ({
      company: j.company_name,
      title: j.title,
      url: j.url,
      description: j.description ? stripTags(j.description).slice(0, 200) : "",
      source: "company" as const,
      ...(j.candidate_required_location ? { location: j.candidate_required_location } : {}),
      ...(j.publication_date ? { postedAt: new Date(j.publication_date).toISOString() } : {}),
    }));
  } catch {
    return [];
  }
}

// ─── Server function ──────────────────────────────────────────────────────────

export const searchJobs = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { role: string; location?: string; sources: ("ba" | "arbeitnow" | "company")[] }) => {
      if (!input || typeof input.role !== "string" || input.role.trim().length < 2) {
        throw new Error("Role is required (at least 2 characters)");
      }
      const sources =
        Array.isArray(input.sources) && input.sources.length > 0
          ? input.sources
          : (["ba", "arbeitnow", "company"] as const);
      return {
        role: input.role.trim().slice(0, 120),
        location: (input.location ?? "").trim().slice(0, 80),
        sources: sources as ("ba" | "arbeitnow" | "company")[],
      };
    },
  )
  .handler(async ({ data }) => {
    const suggestions = await searchJobsInternal(data);
    return { suggestions };
  });

export async function searchJobsInternal(data: {
  role: string;
  location?: string;
  sources: ("ba" | "arbeitnow" | "company")[];
}): Promise<SuggestedJob[]> {
  const { role, location = "", sources } = data;

  const wantsBA = sources.includes("ba");
  const wantsArbeitnow = sources.includes("arbeitnow");
  const wantsCompany = sources.includes("company");

  const [baJobs, arbeitnowJobs, remoteJobs] = await Promise.all([
    wantsBA ? fetchBAJobs(role, location) : Promise.resolve([]),
    wantsArbeitnow ? fetchArbeitnowJobs(role, location) : Promise.resolve([]),
    wantsCompany ? fetchRemotiveJobs(role) : Promise.resolve([]),
  ]);

  const seen = new Set<string>();
  const suggestions: SuggestedJob[] = [];

  for (const job of baJobs) {
    const suggested = baToSuggested(job, "ba");
    if (seen.has(suggested.url)) continue;
    seen.add(suggested.url);
    suggestions.push(suggested);
  }

  for (const job of arbeitnowJobs) {
    if (seen.has(job.url)) continue;
    seen.add(job.url);
    suggestions.push(job);
  }

  for (const job of remoteJobs) {
    if (seen.has(job.url)) continue;
    seen.add(job.url);
    suggestions.push(job);
  }

  const words = role.toLowerCase().split(/\s+/).filter(Boolean);
  const exactPhrase = role.toLowerCase();

  function relevance(job: SuggestedJob): number {
    const haystack = `${job.title} ${job.company}`.toLowerCase();
    if (haystack.includes(exactPhrase)) return 3;
    const matched = words.filter((w) => haystack.includes(w)).length;
    if (matched === words.length) return 2;
    return matched; // 0..words.length-1
  }

  suggestions.sort((a, b) => {
    const rDiff = relevance(b) - relevance(a);
    if (rDiff !== 0) return rDiff;
    // Same relevance tier → newest first, undated last
    if (!a.postedAt && !b.postedAt) return 0;
    if (!a.postedAt) return 1;
    if (!b.postedAt) return -1;
    return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
  });

  return suggestions.slice(0, 90);
}
