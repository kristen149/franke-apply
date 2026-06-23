import { createServerFn } from "@tanstack/react-start";

export type ExtractedJob = {
  company: string;
  title: string;
  description: string;
  location?: string;
};

function isValidUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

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

function stripHtml(html: string): string {
  return htmlDecode(
    html
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<\/div>/gi, "\n")
      .replace(/<\/li>/gi, "\n")
      .replace(/<\/h[1-6]>/gi, "\n\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Parses all <script type="application/ld+json"> blocks looking for a JobPosting node.
function extractJsonLd(html: string): Partial<ExtractedJob> | null {
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      const parsed: unknown = JSON.parse(m[1]);
      const nodes: unknown[] = Array.isArray(parsed)
        ? (parsed as unknown[])
        : typeof parsed === "object" && parsed !== null && "@graph" in (parsed as object)
          ? ((parsed as Record<string, unknown>)["@graph"] as unknown[])
          : [parsed];

      for (const node of nodes) {
        if (typeof node !== "object" || node === null) continue;
        const n = node as Record<string, unknown>;
        const type = n["@type"];
        const isJobPosting =
          type === "JobPosting" ||
          (Array.isArray(type) && (type as string[]).includes("JobPosting"));
        if (!isJobPosting) continue;

        const org = (n.hiringOrganization ?? n.employer ?? {}) as Record<string, unknown>;
        const company = typeof org.name === "string" ? org.name.trim() : "";

        let locationStr = "";
        const loc = n.jobLocation;
        if (loc) {
          const locObj = Array.isArray(loc) ? (loc as unknown[])[0] : loc;
          if (typeof locObj === "object" && locObj !== null) {
            const addr = (locObj as Record<string, unknown>).address;
            if (typeof addr === "string") {
              locationStr = addr;
            } else if (typeof addr === "object" && addr !== null) {
              const a = addr as Record<string, unknown>;
              locationStr = [a.addressLocality, a.addressRegion, a.addressCountry]
                .filter(Boolean)
                .join(", ");
            }
          }
        }

        const description = typeof n.description === "string" ? stripHtml(n.description) : "";
        const title = typeof n.title === "string" ? n.title.trim() : "";

        return { company, title, description, location: locationStr || undefined };
      }
    } catch {
      /* skip malformed JSON blocks */
    }
  }
  return null;
}

function extractMeta(html: string): { title: string; description: string } {
  const tag = (re: RegExp) => {
    const m = re.exec(html);
    return m ? htmlDecode(m[1]).trim() : "";
  };
  const ogTitle =
    tag(/property=["']og:title["'][^>]*content=["']([^"']{1,300})["']/i) ||
    tag(/content=["']([^"']{1,300})["'][^>]*property=["']og:title["']/i);
  const ogDesc =
    tag(/property=["']og:description["'][^>]*content=["']([^"']{1,2000})["']/i) ||
    tag(/content=["']([^"']{1,2000})["'][^>]*property=["']og:description["']/i);
  const htmlTitle = tag(/<title[^>]*>([^<]{1,300})<\/title>/i);
  return { title: ogTitle || htmlTitle, description: ogDesc };
}

function cleanTitle(raw: string): string {
  return raw
    .replace(
      /\s*[-|·–—]\s*(LinkedIn|Stepstone|StepStone|Indeed|Xing|Glassdoor|Monster|Karriere|JobScout|Stellenanzeigen|Arbeitsagentur|Jobware)[^\n]*/i,
      "",
    )
    .trim()
    .slice(0, 200);
}

// For direct company career sites, infer the company from the hostname.
function companyFromHost(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const jobBoards = [
      "linkedin.com", "stepstone.", "indeed.com", "xing.com",
      "glassdoor.", "monster.", "karriere.at", "jobscout", "jobs.ch",
      "stellenanzeigen.", "arbeitsagentur.", "greenhouse.io", "lever.co",
      "ashbyhq.com", "myworkday.com", "smartrecruiters.", "successfactors.",
      "taleo.", "breezy.hr", "workable.com", "personio.",
    ];
    if (jobBoards.some((b) => host.includes(b))) return "";
    const parts = host.split(".");
    // jobs.company.com / careers.company.com → use second part
    if (
      parts.length >= 3 &&
      ["jobs", "careers", "apply", "work", "talent", "hire"].includes(parts[0])
    ) {
      return parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
    }
    return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  } catch {
    return "";
  }
}

// LinkedIn embeds Voyager JSON inside <code> tags. Try to extract title/company from it.
function extractLinkedInFallback(html: string): { title?: string; company?: string } {
  const m = /<code[^>]*>([\s\S]{0,80000}?)<\/code>/i.exec(html);
  if (!m) return {};
  try {
    const parsed = JSON.parse(htmlDecode(m[1])) as Record<string, unknown>;
    const included = parsed.included as Array<Record<string, unknown>> | undefined;
    if (!Array.isArray(included)) return {};
    const card = included.find(
      (x) => typeof x["$type"] === "string" && x["$type"].includes("JobPostingCard"),
    );
    if (card) {
      return {
        title: typeof card.title === "string" ? card.title : undefined,
        company:
          typeof card.companyName === "string"
            ? card.companyName
            : typeof (card.primaryDescription as Record<string, unknown> | undefined)?.text === "string"
              ? (card.primaryDescription as Record<string, unknown>).text as string
              : undefined,
      };
    }
  } catch {
    /* ignore */
  }
  return {};
}

export const extractJobFromUrl = createServerFn({ method: "POST" })
  .inputValidator((input: { url: string }) => {
    if (!input || typeof input.url !== "string" || !isValidUrl(input.url.trim())) {
      throw new Error("A valid http(s) job URL is required");
    }
    return { url: input.url.trim().slice(0, 500) };
  })
  .handler(async ({ data }): Promise<ExtractedJob> => {
    const { url } = data;
    const isLinkedIn = url.includes("linkedin.com");

    let res: Response;
    try {
      res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9,de;q=0.8",
          "Cache-Control": "no-cache",
        },
        redirect: "follow",
      });
    } catch (e) {
      throw new Error(
        `Could not reach the job page. Check the URL and try again. (${(e as Error).message})`,
      );
    }

    if (!res.ok) {
      if (res.status === 403 || res.status === 401) {
        throw new Error(
          isLinkedIn
            ? "LinkedIn requires login to view this posting. Open it in your browser, copy the description, and paste it manually."
            : `Access denied (HTTP ${res.status}). Try pasting the job details manually.`,
        );
      }
      throw new Error(`Failed to fetch the job page (HTTP ${res.status}). Paste the details manually.`);
    }

    // Read up to 1 MB to avoid memory issues on large pages.
    let html = "";
    const reader = res.body?.getReader();
    if (reader) {
      const decoder = new TextDecoder("utf-8", { fatal: false });
      let bytes = 0;
      while (bytes < 1_000_000) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        html += decoder.decode(value, { stream: true });
        bytes += value.length;
      }
      reader.cancel();
    } else {
      html = await res.text();
    }

    // 1. JSON-LD structured data — most reliable, used by LinkedIn, Stepstone, Greenhouse, Lever, Ashby, etc.
    const jsonLd = extractJsonLd(html);

    // 2. Open Graph / HTML title as fallback
    const meta = extractMeta(html);

    // 3. LinkedIn Voyager JSON fallback (when JSON-LD is absent)
    const liData = isLinkedIn ? extractLinkedInFallback(html) : {};

    const company = (jsonLd?.company || liData.company || companyFromHost(url) || "").trim().slice(0, 120);
    const title = cleanTitle(jsonLd?.title || liData.title || meta.title || "").slice(0, 200);
    const description = (jsonLd?.description || meta.description || "").trim().slice(0, 4000);
    const location = (jsonLd?.location || "").trim().slice(0, 120) || undefined;

    if (!title && !description) {
      throw new Error(
        isLinkedIn
          ? "LinkedIn requires login to view this posting. Open it in your browser, copy the description, and paste it manually."
          : "Could not extract job details from this page. The site may block automated access — paste the details manually.",
      );
    }

    return {
      company,
      title: title || "Untitled position",
      description,
      location,
    };
  });
