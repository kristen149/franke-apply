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

function companyFromHost(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("linkedin.com") || host.includes("stepstone") || host.includes("indeed") || host.includes("xing")) return "";
    const base = host.split(".")[0];
    return base.charAt(0).toUpperCase() + base.slice(1);
  } catch {
    return "";
  }
}

export const extractJobFromUrl = createServerFn({ method: "POST" })
  .inputValidator((input: { url: string }) => {
    if (!input || typeof input.url !== "string" || !isValidUrl(input.url.trim())) {
      throw new Error("A valid http(s) job URL is required");
    }
    return { url: input.url.trim().slice(0, 500) };
  })
  .handler(async ({ data }): Promise<ExtractedJob> => {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey) throw new Error("FIRECRAWL_API_KEY is not configured");

    const res = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url: data.url,
        formats: [
          "markdown",
          {
            type: "json",
            prompt:
              "Extract the job posting: company (hiring company name), title (job title), location (city/country/remote), description (3–6 sentence summary of responsibilities and requirements, in the page's original language). Return only those fields.",
            schema: {
              type: "object",
              properties: {
                company: { type: "string" },
                title: { type: "string" },
                location: { type: "string" },
                description: { type: "string" },
              },
              required: ["title", "description"],
            },
          },
        ],
        onlyMainContent: true,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Firecrawl ${res.status}: ${text.slice(0, 200)}`);
    }

    const json = (await res.json()) as {
      data?: {
        json?: Partial<ExtractedJob>;
        markdown?: string;
        metadata?: { title?: string; description?: string };
      };
    };
    const payload = json.data ?? {};
    const j = payload.json ?? {};
    const meta = payload.metadata ?? {};

    const title = (j.title || meta.title || "").trim().replace(/\s*[-|·–]\s*(LinkedIn|StepStone|Stepstone|Indeed|Xing).*$/i, "").slice(0, 200);
    const company = (j.company || companyFromHost(data.url) || "").trim().slice(0, 120);
    const location = (j.location || "").trim().slice(0, 120);
    const description = (j.description || meta.description || (payload.markdown || "").slice(0, 800)).trim().slice(0, 1500);

    if (!title && !description) {
      throw new Error("Could not extract job details from this page. Paste manually.");
    }

    return { company, title: title || "Untitled position", description, location: location || undefined };
  });
