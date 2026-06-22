import { createServerFn } from "@tanstack/react-start";

export type SuggestedJob = {
  company: string;
  title: string;
  url: string;
  description: string;
  source: "linkedin" | "stepstone" | "company";
  location?: string;
};

type FirecrawlSearchResult = {
  url?: string;
  title?: string;
  description?: string;
  markdown?: string;
};

type FirecrawlSearchResponse = {
  success?: boolean;
  data?: FirecrawlSearchResult[] | { web?: FirecrawlSearchResult[] };
};

function cleanTitle(raw: string): { title: string; companyFromTitle?: string } {
  let t = raw.trim();
  // Strip trailing site name patterns
  t = t.replace(/\s*[-|·–]\s*(LinkedIn|StepStone|Stepstone|Indeed|Xing|Glassdoor).*$/i, "");
  // Try split "Title at Company" or "Title | Company"
  const atMatch = t.match(/^(.*?)\s+(?:at|bei|@)\s+(.+)$/i);
  if (atMatch) return { title: atMatch[1].trim(), companyFromTitle: atMatch[2].trim() };
  const pipeParts = t.split(/\s*[|·–]\s*/);
  if (pipeParts.length >= 2) {
    return { title: pipeParts[0].trim(), companyFromTitle: pipeParts[pipeParts.length - 1].trim() };
  }
  return { title: t };
}

function companyFromHost(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host.includes("linkedin.com")) return "";
    if (host.includes("stepstone")) return "";
    const base = host.split(".")[0];
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "";
  }
}

function detectSource(url: string): SuggestedJob["source"] {
  if (url.includes("linkedin.com")) return "linkedin";
  if (url.includes("stepstone")) return "stepstone";
  return "company";
}

async function firecrawlSearch(query: string, limit: number, apiKey: string): Promise<FirecrawlSearchResult[]> {
  const res = await fetch("https://api.firecrawl.dev/v2/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      limit,
      lang: "en",
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Firecrawl ${res.status}: ${text.slice(0, 200)}`);
  }
  const json = (await res.json()) as FirecrawlSearchResponse;
  const data = json.data;
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.web)) return data.web;
  return [];
}

export const searchJobs = createServerFn({ method: "POST" })
  .inputValidator(
    (input: { role: string; location?: string; sources: ("linkedin" | "stepstone" | "company")[] }) => {
      if (!input || typeof input.role !== "string" || input.role.trim().length < 2) {
        throw new Error("Role is required");
      }
      const sources = Array.isArray(input.sources) && input.sources.length > 0
        ? input.sources
        : (["linkedin", "stepstone", "company"] as const);
      return {
        role: input.role.trim().slice(0, 120),
        location: (input.location || "").trim().slice(0, 80),
        sources: sources as ("linkedin" | "stepstone" | "company")[],
      };
    }
  )
  .handler(async ({ data }) => {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) throw new Error("FIRECRAWL_API_KEY is not configured");

    const loc = data.location ? ` ${data.location}` : "";
    const queries: { q: string; source: SuggestedJob["source"]; limit: number }[] = [];
    if (data.sources.includes("linkedin"))
      queries.push({ q: `site:linkedin.com/jobs "${data.role}"${loc}`, source: "linkedin", limit: 5 });
    if (data.sources.includes("stepstone"))
      queries.push({ q: `site:stepstone.de "${data.role}"${loc}`, source: "stepstone", limit: 5 });
    if (data.sources.includes("company"))
      queries.push({ q: `"${data.role}"${loc} (careers OR jobs OR stellenangebot) -site:linkedin.com -site:stepstone.de -site:indeed.com -site:xing.com`, source: "company", limit: 5 });

    const settled = await Promise.allSettled(queries.map((q) => firecrawlSearch(q.q, q.limit, apiKey)));

    const seen = new Set<string>();
    const suggestions: SuggestedJob[] = [];
    settled.forEach((r, idx) => {
      if (r.status !== "fulfilled") return;
      const declaredSource = queries[idx].source;
      for (const item of r.value) {
        const url = item.url?.trim();
        if (!url || seen.has(url)) continue;
        seen.add(url);
        const rawTitle = item.title || "Untitled position";
        const { title, companyFromTitle } = cleanTitle(rawTitle);
        const source = detectSource(url) || declaredSource;
        const company = companyFromTitle || companyFromHost(url) || "Unknown company";
        const description = (item.description || item.markdown || "").trim().slice(0, 600);
        suggestions.push({
          company,
          title,
          url,
          description,
          source,
          location: data.location || undefined,
        });
      }
    });

    return { suggestions: suggestions.slice(0, 15) };
  });
