import { createServerFn } from "@tanstack/react-start";

export type ExtractedJob = {
  company: string;
  title: string;
  description: string;
  location?: string;
  recruiterName?: string;
  recruiterEmail?: string;
  recruiterPhone?: string;
};

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

function isValidUrl(s: string): boolean {
  try {
    const u = new URL(s);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  // German umlauts and ligatures
  auml: "ä",
  Auml: "Ä",
  ouml: "ö",
  Ouml: "Ö",
  uuml: "ü",
  Uuml: "Ü",
  szlig: "ß",
  // French / common European
  eacute: "é",
  Eacute: "É",
  egrave: "è",
  Egrave: "È",
  ecirc: "ê",
  Ecirc: "Ê",
  agrave: "à",
  Agrave: "À",
  acirc: "â",
  Acirc: "Â",
  aring: "å",
  Aring: "Å",
  aacute: "á",
  Aacute: "Á",
  atilde: "ã",
  Atilde: "Ã",
  aelig: "æ",
  AElig: "Æ",
  iacute: "í",
  Iacute: "Í",
  igrave: "ì",
  icirc: "î",
  iuml: "ï",
  oacute: "ó",
  Oacute: "Ó",
  ograve: "ò",
  ocirc: "ô",
  otilde: "õ",
  oslash: "ø",
  uacute: "ú",
  Uacute: "Ú",
  ugrave: "ù",
  ucirc: "û",
  ccedil: "ç",
  Ccedil: "Ç",
  ntilde: "ñ",
  Ntilde: "Ñ",
  // Typography
  ndash: "–",
  mdash: "—",
  hellip: "…",
  bull: "•",
  middot: "·",
  laquo: "«",
  raquo: "»",
  euro: "€",
  copy: "©",
  reg: "®",
  trade: "™",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

function htmlDecode(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d, 10)))
    .replace(/&([a-zA-Z]{2,8});/g, (match, name) => NAMED_ENTITIES[name] ?? match);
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

        // Extract recruiter / contact person from standard and custom JSON-LD fields
        let recruiterName: string | undefined;
        let recruiterEmail: string | undefined;
        let recruiterPhone: string | undefined;
        const contactSources = [
          n.applicationContact,
          (org as Record<string, unknown>).contactPoint,
          n.recruiter,
          n.contact,
        ].filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null);
        for (const cp of contactSources) {
          if (!recruiterName && typeof cp.name === "string") recruiterName = cp.name.trim();
          if (!recruiterEmail && typeof cp.email === "string") recruiterEmail = cp.email.trim();
          if (!recruiterPhone && typeof cp.telephone === "string")
            recruiterPhone = cp.telephone.trim();
        }

        return {
          company,
          title,
          description,
          location: locationStr || undefined,
          recruiterName,
          recruiterEmail,
          recruiterPhone,
        };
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

// Scans plain text for recruiter contact info (email, phone, name near contact keywords).
function extractContactInfo(text: string): { name?: string; email?: string; phone?: string } {
  const emailM = /[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i.exec(text);
  const email = emailM?.[0];

  // German phone numbers only. Two anchored forms:
  //   International: +49 or 0049, optional (0), then space-separated digit groups
  //   Local:         0 + 2-5 digit area code + mandatory space + subscriber digits
  // A mandatory space after the prefix/area code rules out unspaced reference numbers.
  // Dots excluded so dates never match.
  const phoneM =
    /(?:(?:\+49|0049)(?:\s?\(0\))?\s[\d\s()\-/]{6,20}\d|0\d{2,4}\s[\d\s()\-/]{4,15}\d)/.exec(text);
  const phone = phoneM?.[0].replace(/\s+/g, " ").trim();

  // Name following a contact keyword. Two-step: find keyword case-insensitively,
  // then match the name WITHOUT /i so [A-ZÄÖÜ] only accepts true uppercase — preventing
  // lowercase body text like "für unser Projektmanagement…" from being captured as a name.
  let name: string | undefined;
  const keywordM =
    /(?:Ansprechpartner(?:in)?|Kontaktperson|Ihr\s+Kontakt|Contact\s*(?:Person)?|Recruiter|Talent\s+Acquisition|HR\s*(?:Contact|Manager)?)[:\s]+/i.exec(
      text,
    );
  if (keywordM) {
    const after = text.slice(keywordM.index + keywordM[0].length);
    // Each word must start with a true uppercase letter; allow 2–4 words (handles "Dr. Max Müller")
    const nameCapture =
      /^((?:(?:Dr|Prof|Hr|Fr)\.\s+)?[A-ZÄÖÜ][a-zäöüß\w]+(?: [A-ZÄÖÜ][a-zäöüß\w]+){1,3})/.exec(
        after,
      );
    name = nameCapture?.[1]?.trim();
  }

  // If no keyword-matched name, derive from email local-part (vorname.nachname@ → "Vorname Nachname")
  if (!name && email) {
    const GENERIC =
      /^(?:info|jobs?|career|careers|recruiting|recruitment|bewerbung|hr|talent|apply|contact|hello|mail|post|noreply|no-reply|office|team|support|service|personal|personalabteilung|hrbp)$/i;
    const local = email
      .split("@")[0]
      .replace(/[._-]+/g, ".")
      .toLowerCase();
    const parts = local.split(".").filter((p) => /^[a-zäöüß]{2,}$/i.test(p) && !GENERIC.test(p));
    if (parts.length >= 2) {
      name = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
    }
  }

  return {
    name: name || undefined,
    email: email || undefined,
    phone: phone || undefined,
  };
}

// Fallback for sites that render their description in plain HTML without JSON-LD.
// Strips nav/header/footer noise, then returns the largest text block found inside
// semantic job-description containers, or the largest block in <main>/<article>.
function extractBodyContent(html: string): string {
  // Remove noise sections
  const cleaned = html
    .replace(/<(nav|header|footer|aside|script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  // Try common job-description container class/id patterns first
  const containerRe =
    /(?:class|id)=["'][^"']*(?:job[-_]?desc|stellenbeschr|beschreibung|job[-_]?detail|job[-_]?content|posting[-_]?content|vacancy[-_]?desc)[^"']*["'][^>]*>([\s\S]{300,10000}?)(?=<(?:div|section|article|aside|footer|nav)\s)/i;
  const containerMatch = containerRe.exec(cleaned);
  if (containerMatch) {
    const text = stripHtml(containerMatch[1]).trim();
    if (text.length > 200) return text;
  }

  // Fall back to <main> or <article>
  const semanticRe = /<(?:main|article)[^>]*>([\s\S]{300,}?)<\/(?:main|article)>/i;
  const semanticMatch = semanticRe.exec(cleaned);
  if (semanticMatch) {
    const text = stripHtml(semanticMatch[1]).trim();
    if (text.length > 200) return text;
  }

  // Last resort: strip the entire cleaned body. nav/header/footer/aside/script/style
  // are already removed above, so the remaining text is mostly job content.
  // Handles sites like jobexport.de that render content in plain <div> containers
  // with no recognised class names and no semantic wrappers.
  const fullText = stripHtml(cleaned).trim();
  if (fullText.length > 300) return fullText.slice(0, 20000);

  return "";
}

// For direct company career sites, infer the company from the hostname.
function companyFromHost(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const jobBoards = [
      "linkedin.com",
      "stepstone.",
      "indeed.com",
      "xing.com",
      "glassdoor.",
      "monster.",
      "karriere.at",
      "jobscout",
      "jobs.ch",
      "stellenanzeigen.",
      "arbeitsagentur.",
      "greenhouse.io",
      "lever.co",
      "ashbyhq.com",
      "myworkday.com",
      "smartrecruiters.",
      "successfactors.",
      "taleo.",
      "breezy.hr",
      "workable.com",
      "personio.",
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
            : typeof (card.primaryDescription as Record<string, unknown> | undefined)?.text ===
                "string"
              ? ((card.primaryDescription as Record<string, unknown>).text as string)
              : undefined,
      };
    }
  } catch {
    /* ignore */
  }
  return {};
}

// Parses the Angular Universal transfer state from a BA job page HTML.
//
// BA embeds server-side rendered data in <script id="ng-state" type="application/json">.
// Confirmed ng-state structure (from live inspection):
//   {
//     "jobdetail": {
//       "stellenangebotsTitel": "Job Title",
//       "stellenangebotsBeschreibung": "Full description (markdown, not HTML)",
//       "firma": "Company Name",
//       "stellenlokationen": [{ "adresse": { "ort": "City", "region": "REGION" } }],
//       "externeUrl": "https://..." | absent for native BA jobs
//     }
//   }
function extractFromBANgState(
  html: string,
): (Partial<ExtractedJob> & { _redirectUrl?: string }) | null {
  const m = /<script[^>]+id=["']ng-state["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!m) return null;
  try {
    const state = JSON.parse(htmlDecode(m[1])) as Record<string, unknown>;
    const jd = state.jobdetail as Record<string, unknown> | undefined;
    if (typeof jd !== "object" || jd === null) return null;

    const title = (
      typeof jd.stellenangebotsTitel === "string"
        ? jd.stellenangebotsTitel
        : typeof jd.titel === "string"
          ? jd.titel
          : ""
    ).trim();

    // The description is already plain text with markdown formatting — stripHtml is safe to call.
    const description = stripHtml(
      typeof jd.stellenangebotsBeschreibung === "string"
        ? jd.stellenangebotsBeschreibung
        : typeof jd.stellenbeschreibung === "string"
          ? jd.stellenbeschreibung
          : "",
    ).trim();

    // Company is "firma" in ng-state (not "arbeitgeberName").
    const company = (
      typeof jd.firma === "string"
        ? jd.firma
        : typeof jd.arbeitgeberName === "string"
          ? jd.arbeitgeberName
          : ""
    )
      .trim()
      .slice(0, 120);

    // Location is in "stellenlokationen[0].adresse" (not "arbeitsorte").
    let locationStr = "";
    const loks = jd.stellenlokationen;
    if (Array.isArray(loks) && loks.length > 0) {
      const addr = (loks[0] as Record<string, unknown>).adresse as
        | Record<string, unknown>
        | undefined;
      if (addr) locationStr = [addr.ort, addr.region].filter(Boolean).join(", ");
    }

    // For aggregated/external jobs BA populates "externeUrl".
    const externeUrl =
      typeof jd.externeUrl === "string" && jd.externeUrl.startsWith("http")
        ? jd.externeUrl
        : undefined;

    if (!externeUrl && !title && !description) return null;
    return {
      company,
      title,
      description,
      location: locationStr || undefined,
      _redirectUrl: externeUrl,
    };
  } catch {
    return null;
  }
}

// Bundesagentur für Arbeit job pages are Angular SPAs. The full description is only
// available through Angular Universal's server-side transfer state (ng-state JSON block).
//
// Confirmed from live testing:
//  - BA REST API returns 403 for all requests (no-auth, X-API-Key, OAuth client_credentials).
//  - Fetching with Googlebot UA triggers Angular Universal SSR, which embeds the full job
//    data in <script id="ng-state" type="application/json">.
//  - og:description fallback is only ~300 chars (OG meta limit) — used as last resort.
async function extractFromBA(url: string): Promise<Partial<ExtractedJob> | null> {
  if (!/arbeitsagentur\.de\/jobsuche\/jobdetail\//.test(url)) return null;

  // ── Fetch HTML with Googlebot UA to trigger Angular Universal SSR ─────────
  // With a normal browser UA, BA serves a minimal HTML shell. With Googlebot,
  // Angular Universal pre-renders the full page and embeds job data in ng-state.
  let html = "";
  for (const ua of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    UA,
  ]) {
    try {
      const r = await fetch(url, {
        headers: {
          "User-Agent": ua,
          Accept: "text/html,*/*;q=0.8",
          "Accept-Language": "de-DE,de;q=0.9",
        },
        redirect: "follow",
      });
      if (r.ok) {
        html = await r.text();
        break;
      }
    } catch {
      /* try next UA */
    }
  }
  if (!html) return null;

  // ── Primary: Angular Universal transfer state (ng-state) ─────────────────
  const ngResult = extractFromBANgState(html);
  if (ngResult) {
    if (ngResult._redirectUrl)
      return { _redirectUrl: ngResult._redirectUrl } as unknown as Partial<ExtractedJob>;
    const { _redirectUrl: _, ...rest } = ngResult;
    if (rest.title || rest.description) return rest;
  }

  // ── Fallback: og:description (~300 chars max) ─────────────────────────────
  const meta = extractMeta(html);
  let company = "";
  let title = meta.title || "";
  const colonIdx = title.indexOf(": ");
  if (colonIdx > 0 && colonIdx < 60) {
    company = title.slice(0, colonIdx).trim();
    title = title.slice(colonIdx + 2).trim();
  }
  title = title.replace(/\s+bei\s+.+$/i, "").trim();
  const description = meta.description ? stripHtml(meta.description).trim() : "";
  if (!title && !description) return null;
  return { company, title, description };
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

    // Try site-specific API extractors before falling back to HTML parsing.
    const baData = await extractFromBA(url);
    // If BA found an external URL embedded in the page, follow it for the full description.
    const baRedirect = (baData as Record<string, unknown> | null)?._redirectUrl as
      | string
      | undefined;
    let effectiveUrl = baRedirect ?? url;

    if (!baRedirect && baData && (baData.description || baData.title)) {
      const baDescription = (baData.description ?? "").trim().slice(0, 20000);
      const baContact = extractContactInfo(baDescription);
      return {
        company: (baData.company ?? "").trim().slice(0, 120),
        title: cleanTitle(baData.title ?? "").slice(0, 200) || "Untitled position",
        description: baDescription,
        location: baData.location,
        recruiterName: baData.recruiterName || baContact.name,
        recruiterEmail: baData.recruiterEmail || baContact.email,
        recruiterPhone: baData.recruiterPhone || baContact.phone,
      };
    }

    const isLinkedIn = effectiveUrl.includes("linkedin.com");

    let res: Response;
    try {
      res = await fetch(effectiveUrl, {
        headers: {
          "User-Agent": UA,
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
      throw new Error(
        `Failed to fetch the job page (HTTP ${res.status}). Paste the details manually.`,
      );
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

    // 4. Body content fallback for sites with HTML descriptions but no JSON-LD (e.g. jobexport.de)
    const bodyContent =
      !jsonLd?.description || jsonLd.description.length < 200 ? extractBodyContent(html) : "";

    const company = (jsonLd?.company || liData.company || companyFromHost(effectiveUrl) || "")
      .trim()
      .slice(0, 120);
    const title = cleanTitle(jsonLd?.title || liData.title || meta.title || "").slice(0, 200);
    // stripHtml applied here as a safety net: jsonLd/bodyContent are already stripped,
    // but meta.description can contain HTML tags if og:description held HTML-encoded markup
    // (join.com and similar sites encode <p><strong>… as &lt;p&gt;&lt;strong&gt;… in the meta tag,
    // and htmlDecode in extractMeta turns those entities back into literal tags).
    const description = stripHtml(jsonLd?.description || bodyContent || meta.description || "")
      .trim()
      .slice(0, 20000);
    const location = (jsonLd?.location || "").trim().slice(0, 120) || undefined;

    if (!title && !description) {
      throw new Error(
        isLinkedIn
          ? "LinkedIn requires login to view this posting. Open it in your browser, copy the description, and paste it manually."
          : "Could not extract job details from this page. The site may block automated access — paste the details manually.",
      );
    }

    // Prefer JSON-LD contact fields; fall back to scanning the description text
    const textContact = extractContactInfo(description);
    const recruiterName = jsonLd?.recruiterName || textContact.name;
    const recruiterEmail = jsonLd?.recruiterEmail || textContact.email;
    const recruiterPhone = jsonLd?.recruiterPhone || textContact.phone;

    return {
      company,
      title: title || "Untitled position",
      description,
      location,
      recruiterName,
      recruiterEmail,
      recruiterPhone,
    };
  });
