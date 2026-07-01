import { createServerFn } from "@tanstack/react-start";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const MODEL = "google/gemini-3-flash-preview";

type ContentPart =
  | { type: "text"; text: string }
  | { type: "file"; file: { filename: string; file_data: string } };

export type UploadedFile = {
  name: string;
  mimeType: string;
  /** base64-encoded contents WITHOUT the data: prefix */
  data: string;
};

export function buildFilePart(file: UploadedFile, label: string): ContentPart[] {
  // PDF → use file part. Text-like → decode as plain text.
  if (file.mimeType === "application/pdf" || /\.pdf$/i.test(file.name)) {
    return [
      { type: "text", text: `${label} (PDF, filename: ${file.name}):` },
      {
        type: "file",
        file: {
          filename: file.name,
          file_data: `data:application/pdf;base64,${file.data}`,
        },
      },
    ];
  }
  const text = (() => {
    try {
      // atob in Node 20+ / workerd
      return atob(file.data);
    } catch {
      return Buffer.from(file.data, "base64").toString("utf8");
    }
  })().slice(0, 25000);
  return [{ type: "text", text: `${label} (${file.name}):\n\n${text}` }];
}

export async function callGateway(
  messages: { role: string; content: ContentPart[] | string }[],
): Promise<string> {
  const apiKey = process.env.LOVABLE_API_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  const openaiApiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
  const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;

  if (!apiKey && !geminiApiKey && !openaiApiKey && !mistralApiKey) {
    throw new Error(
      "No AI API key is configured. Please configure LOVABLE_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, or MISTRAL_API_KEY in your local .env file.",
    );
  }

  const errors: string[] = [];

  // 1) Use Mistral API as primary provider if MISTRAL_API_KEY is provided
  if (mistralApiKey) {
    try {
      const url = "https://api.mistral.ai/v1/chat/completions";
      const formattedMessages = messages.map((m) => {
        if (typeof m.content === "string") {
          return m;
        }

        let textContent = "";
        for (const p of m.content) {
          if (p.type === "text") {
            textContent += p.text + "\n";
          } else if (p.type === "file") {
            textContent += `[File Attached: ${p.file.filename}]\n`;
          }
        }
        return {
          role: m.role,
          content: textContent.trim(),
        };
      });

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${mistralApiKey}`,
        },
        body: JSON.stringify({
          model: "mistral-small-latest",
          messages: formattedMessages,
          response_format: { type: "json_object" },
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Mistral API ${res.status}: ${text.slice(0, 250)}`);
      }

      const json = (await res.json()) as any;
      const content = json.choices?.[0]?.message?.content;
      if (!content) throw new Error("Empty AI response from Mistral");
      return content;
    } catch (err: any) {
      console.error("Mistral API call failed, falling back to next provider:", err);
      errors.push(err?.message || String(err));
    }
  }

  // 2) Use native Google Gemini API as fallback if GEMINI_API_KEY is provided
  if (geminiApiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${geminiApiKey}`;

      const systemMsg = messages.find((m) => m.role === "system");
      const systemInstruction = systemMsg
        ? {
            parts: [
              {
                text:
                  typeof systemMsg.content === "string"
                    ? systemMsg.content
                    : systemMsg.content.map((p) => (p.type === "text" ? p.text : "")).join("\n"),
              },
            ],
          }
        : undefined;

      const contents = messages
        .filter((m) => m.role !== "system")
        .map((m) => {
          const role = m.role === "assistant" ? "model" : "user";
          const parts: any[] = [];

          if (typeof m.content === "string") {
            parts.push({ text: m.content });
          } else {
            for (const p of m.content) {
              if (p.type === "text") {
                parts.push({ text: p.text });
              } else if (p.type === "file") {
                const match = p.file.file_data.match(/^data:([^;]+);base64,(.+)$/);
                if (match) {
                  parts.push({
                    inlineData: {
                      mimeType: match[1],
                      data: match[2],
                    },
                  });
                }
              }
            }
          }

          return { role, parts };
        });

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents,
          systemInstruction,
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Gemini API ${res.status}: ${text.slice(0, 250)}`);
      }

      const json = (await res.json()) as any;
      const content = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) throw new Error("Empty AI response from Gemini");
      return content;
    } catch (err: any) {
      console.error("Gemini API call failed, falling back to next provider:", err);
      errors.push(err?.message || String(err));
    }
  }

  // 3) Use OpenAI API if OPENAI_API_KEY is provided
  if (openaiApiKey) {
    try {
      const url = "https://api.openai.com/v1/chat/completions";
      const formattedMessages = messages.map((m) => {
        if (typeof m.content === "string") {
          return m;
        }

        let textContent = "";
        for (const p of m.content) {
          if (p.type === "text") {
            textContent += p.text + "\n";
          } else if (p.type === "file") {
            textContent += `[File Attached: ${p.file.filename}]\n`;
          }
        }
        return {
          role: m.role,
          content: textContent.trim(),
        };
      });

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiApiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: formattedMessages,
          response_format: { type: "json_object" },
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`OpenAI API ${res.status}: ${text.slice(0, 250)}`);
      }

      const json = (await res.json()) as any;
      const content = json.choices?.[0]?.message?.content;
      if (!content) throw new Error("Empty AI response from OpenAI");
      return content;
    } catch (err: any) {
      console.error("OpenAI API call failed, falling back to next provider:", err);
      errors.push(err?.message || String(err));
    }
  }

  // 4) Fall back to the default Lovable AI Gateway
  try {
    const res = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey ?? "",
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 429)
      throw new Error("Lovable AI rate limit reached. Try again in a minute.");
    if (res.status === 402)
      throw new Error("Lovable AI credits exhausted. Add credits in Settings → Plans & credits.");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Lovable AI ${res.status}: ${text.slice(0, 250)}`);
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty AI response");
    return content;
  } catch (err: any) {
    errors.push(err?.message || String(err));
    throw new Error(`All AI providers failed. Details: ${errors.join(" | ")}`);
  }
}

function safeParse<T>(raw: string): T {
  // Strip optional markdown fences
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

export const fileValidator = (f: unknown): UploadedFile => {
  if (!f || typeof f !== "object") throw new Error("File required");
  const v = f as Record<string, unknown>;
  if (typeof v.name !== "string" || typeof v.mimeType !== "string" || typeof v.data !== "string") {
    throw new Error("Invalid file payload");
  }
  if (v.data.length > 8_000_000) throw new Error("File too large (max ~6MB).");
  return { name: v.name.slice(0, 200), mimeType: v.mimeType.slice(0, 100), data: v.data };
};

// ─────────────────────────────────────────────────────────────────────────────
// 1) ATS analysis: resume vs job description
// ─────────────────────────────────────────────────────────────────────────────

export type AtsResult = {
  score: number; // 0–100
  matched: string[];
  missing: string[];
  summary: string; // short, 2-3 sentence advisory
};

export const analyzeAts = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as { resume?: unknown; jobDescription?: unknown; lang?: unknown };
    if (typeof v.jobDescription !== "string" || v.jobDescription.trim().length < 30) {
      throw new Error("A job description (min 30 characters) is required.");
    }
    return {
      resume: fileValidator(v.resume),
      jobDescription: v.jobDescription.trim().slice(0, 12000),
      lang: (v.lang === "DE" ? "DE" : "EN") as "EN" | "DE",
    };
  })
  .handler(async ({ data }): Promise<AtsResult> => {
    const isDE = data.lang === "DE";
    const system =
      "You are a strict Applicant Tracking System (ATS) matching algorithm. " +
      "Compare the candidate's résumé against the job description and produce an evidence-based match score (0-100). " +
      "CRITICAL EVALUATION RULES: " +
      "1) Evaluate ONLY skills, experience, and tools explicitly stated in the RÉSUMÉ text. Never assume or fabricate candidate skills. " +
      "2) If the résumé lacks required qualifications, technologies, or experience asked for in the job description, heavily deduct points from the score. " +
      "3) If the résumé is empty or unmatched, return a low score (0-35%). " +
      'Return ONLY valid JSON of the shape: {"score": number 0-100, "matched": string[], "missing": string[], "summary": string}. ' +
      "matched = key skills/keywords found in BOTH résumé and JD (max 12, deduplicated). " +
      "missing = important skills/keywords required by the JD but absent from the résumé (max 10). " +
      `summary = 2-3 concise sentences of objective feedback written in ${isDE ? "GERMAN (Deutsch)" : "ENGLISH"}. No prose outside JSON.`;

    let resumeText = "";
    const isPdf = data.resume.mimeType === "application/pdf" || /\.pdf$/i.test(data.resume.name);
    if (isPdf) {
      resumeText = await extractTextFromPdf(data.resume.data);
    } else {
      resumeText = decodeBase64Text(data.resume.data);
    }

    const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    const hasCleanText = resumeText.trim().length > 20;
    let raw = "";

    // Strategy A: Mistral with properly extracted text (fastest, cheapest)
    if (mistralApiKey && hasCleanText) {
      try {
        const url = "https://api.mistral.ai/v1/chat/completions";
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${mistralApiKey}`,
          },
          body: JSON.stringify({
            model: "mistral-small-latest",
            messages: [
              { role: "system", content: system },
              {
                role: "user",
                content: `RÉSUMÉ:\n${resumeText}\n\nJOB DESCRIPTION:\n${data.jobDescription}`,
              },
            ],
            response_format: { type: "json_object" },
          }),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`Mistral API ${res.status}: ${text.slice(0, 250)}`);
        }

        const json = (await res.json()) as any;
        raw = json.choices?.[0]?.message?.content || "";
      } catch (e) {
        console.error("Mistral ATS analysis error:", e);
      }
    }

    // Strategy B: Gemini with native PDF reading (reads the PDF directly — no text extraction needed)
    if (!raw && geminiApiKey && isPdf) {
      try {
        console.log("Using Gemini native PDF reading (text extraction returned empty/garbage)");
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [
              {
                role: "user",
                parts: [
                  { inlineData: { mimeType: "application/pdf", data: data.resume.data } },
                  { text: `\n\nJOB DESCRIPTION:\n${data.jobDescription}` },
                ],
              },
            ],
            generationConfig: { responseMimeType: "application/json" },
          }),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`Gemini API ${res.status}: ${text.slice(0, 250)}`);
        }

        const json = (await res.json()) as any;
        raw = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
      } catch (e) {
        console.error("Gemini native PDF reading failed:", e);
      }
    }

    // Strategy C: callGateway (Lovable Gateway / OpenAI fallback) with file parts or extracted text
    if (!raw) {
      const userContent: ContentPart[] = hasCleanText
        ? [
            {
              type: "text",
              text: `RÉSUMÉ:\n${resumeText}\n\nJOB DESCRIPTION:\n${data.jobDescription}`,
            },
          ]
        : [
            ...buildFilePart(data.resume, "RÉSUMÉ"),
            { type: "text", text: `\n\nJOB DESCRIPTION:\n${data.jobDescription}` },
          ];

      raw = await callGateway([
        { role: "system", content: system },
        { role: "user", content: userContent },
      ]);
    }

    const parsed = safeParse<AtsResult>(raw);
    return {
      score: Math.max(0, Math.min(100, Math.round(parsed.score ?? 0))),
      matched: (parsed.matched ?? []).slice(0, 12).map((s) => String(s).slice(0, 60)),
      missing: (parsed.missing ?? []).slice(0, 10).map((s) => String(s).slice(0, 60)),
      summary: String(parsed.summary ?? "").slice(0, 800),
    };
  });

export type AtsDebugResult = {
  fileMeta: { name: string; mimeType: string; byteSize: number; base64Length: number };
  pdfParseResult: {
    status: "success" | "empty" | "error";
    error?: string;
    textLength: number;
    sample: string;
  };
  fallbackResult: { textLength: number; sample: string };
  selectedTextLength: number;
  selectedTextSample: string;
  qualityCheckPassed: boolean;
  providerUsed: string;
  promptSent: { system: string; userSnippet: string };
  rawAiResponse: string;
  parsedResult: AtsResult | null;
  parseError?: string;
};

export const debugAtsParser = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as { resume?: unknown; jobDescription?: unknown; lang?: unknown };
    return {
      resume: fileValidator(v.resume),
      jobDescription:
        typeof v.jobDescription === "string"
          ? v.jobDescription.trim().slice(0, 12000)
          : "Sample Job Description",
      lang: (v.lang === "DE" ? "DE" : "EN") as "EN" | "DE",
    };
  })
  .handler(async ({ data }): Promise<AtsDebugResult> => {
    const buffer = Buffer.from(data.resume.data, "base64");
    const fileMeta = {
      name: data.resume.name,
      mimeType: data.resume.mimeType,
      byteSize: buffer.length,
      base64Length: data.resume.data.length,
    };

    // Step 1: Try unpdf extraction (same as extractTextFromPdf Strategy 1)
    let unpdfText = "";
    let unpdfError: string | undefined;
    try {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(pdf, { mergePages: true });
      unpdfText = text || "";
    } catch (e: any) {
      unpdfError = String(e?.message || e);
    }

    const unpdfQuality = isQualityText(unpdfText);
    const pdfParseStatus: "success" | "empty" | "error" = unpdfError
      ? "error"
      : unpdfQuality
        ? "success"
        : "empty";

    // Step 2: Regex fallback
    let fallbackText = "";
    try {
      const raw = buffer.toString("binary");
      const matches = raw.match(/\(([^()\\]|\\[\s\S])*\)\s*T[jJ]/g) || [];
      const extracted = matches
        .map((m) =>
          m
            .replace(/^\(/, "")
            .replace(/\)\s*T[jJ]$/, "")
            .replace(/\\([()])/g, "$1"),
        )
        .filter((s) => s.trim().length > 1)
        .join(" ");
      if (extracted.trim().length > 30) {
        fallbackText = cleanPdfMetadata(extracted);
      } else {
        const printable = raw.replace(/[^\x20-\x7E\n\r\t]/g, " ");
        const words = printable.split(/\s+/).filter((w) => w.length > 2 && /[a-zA-Z]/.test(w));
        fallbackText = cleanPdfMetadata(words.join(" ")).slice(0, 15000);
      }
    } catch {
      fallbackText = "";
    }

    // Select best text
    const selectedText = unpdfQuality ? unpdfText : isQualityText(fallbackText) ? fallbackText : "";
    const qualityCheckPassed = selectedText.length > 20;

    const isDE = data.lang === "DE";
    const system =
      "You are a strict Applicant Tracking System (ATS) matching algorithm. " +
      "Compare the candidate's résumé against the job description and produce an evidence-based match score (0-100). " +
      "CRITICAL EVALUATION RULES: " +
      "1) Evaluate ONLY skills, experience, and tools explicitly stated in the RÉSUMÉ text. Never assume or fabricate candidate skills. " +
      "2) If the résumé lacks required qualifications, technologies, or experience asked for in the job description, heavily deduct points from the score. " +
      "3) If the résumé is empty or unmatched, return a low score (0-35%). " +
      'Return ONLY valid JSON of the shape: {"score": number 0-100, "matched": string[], "missing": string[], "summary": string}. ' +
      "matched = key skills/keywords found in BOTH résumé and JD (max 12, deduplicated). " +
      "missing = important skills/keywords required by the JD but absent from the résumé (max 10). " +
      `summary = 2-3 concise sentences of objective feedback written in ${isDE ? "GERMAN (Deutsch)" : "ENGLISH"}. No prose outside JSON.`;

    const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    let providerUsed = "";
    let rawAiResponse = "";
    let userSnippet = "";

    // Strategy A: Mistral with clean text
    if (mistralApiKey && qualityCheckPassed) {
      const userMessage = `RÉSUMÉ:\n${selectedText}\n\nJOB DESCRIPTION:\n${data.jobDescription}`;
      userSnippet = userMessage.slice(0, 500) + "...";
      providerUsed = "Mistral AI (clean text)";
      try {
        const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${mistralApiKey}` },
          body: JSON.stringify({
            model: "mistral-small-latest",
            messages: [
              { role: "system", content: system },
              { role: "user", content: userMessage },
            ],
            response_format: { type: "json_object" },
          }),
        });
        if (!res.ok) throw new Error(`Mistral HTTP ${res.status}`);
        const json = (await res.json()) as any;
        rawAiResponse = json.choices?.[0]?.message?.content || "";
      } catch (e: any) {
        providerUsed += ` [FAILED: ${e?.message}]`;
      }
    }

    // Strategy B: Gemini native PDF reading
    if (!rawAiResponse && geminiApiKey) {
      providerUsed = "Gemini 2.0 Flash (native PDF reading)";
      userSnippet = `[PDF sent as inlineData, ${buffer.length} bytes]\n\nJOB DESCRIPTION:\n${data.jobDescription.slice(0, 300)}...`;
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [
              {
                role: "user",
                parts: [
                  { inlineData: { mimeType: "application/pdf", data: data.resume.data } },
                  { text: `\n\nJOB DESCRIPTION:\n${data.jobDescription}` },
                ],
              },
            ],
            generationConfig: { responseMimeType: "application/json" },
          }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 250)}`);
        }
        const json = (await res.json()) as any;
        rawAiResponse = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
      } catch (e: any) {
        providerUsed += ` [FAILED: ${e?.message}]`;
      }
    }

    // Strategy C: callGateway fallback
    if (!rawAiResponse) {
      providerUsed = "callGateway (Lovable/OpenAI Fallback)";
      const userMessage = qualityCheckPassed
        ? `RÉSUMÉ:\n${selectedText}\n\nJOB DESCRIPTION:\n${data.jobDescription}`
        : "";
      userSnippet = userMessage
        ? userMessage.slice(0, 500) + "..."
        : "[File parts sent via callGateway]";
      const userContent: ContentPart[] = qualityCheckPassed
        ? [{ type: "text", text: userMessage }]
        : [
            ...buildFilePart(data.resume, "RÉSUMÉ"),
            { type: "text", text: `\n\nJOB DESCRIPTION:\n${data.jobDescription}` },
          ];
      rawAiResponse = await callGateway([
        { role: "system", content: system },
        { role: "user", content: userContent },
      ]);
    }

    let parsedResult: AtsResult | null = null;
    let parseError: string | undefined = undefined;
    try {
      parsedResult = safeParse<AtsResult>(rawAiResponse);
    } catch (e: any) {
      parseError = String(e?.message || e);
    }

    return {
      fileMeta,
      pdfParseResult: {
        status: pdfParseStatus,
        error: unpdfError,
        textLength: unpdfText.length,
        sample: unpdfText.slice(0, 400),
      },
      fallbackResult: {
        textLength: fallbackText.length,
        sample: fallbackText.slice(0, 400),
      },
      selectedTextLength: selectedText.length,
      selectedTextSample: selectedText.slice(0, 400),
      qualityCheckPassed,
      providerUsed,
      promptSent: {
        system,
        userSnippet,
      },
      rawAiResponse,
      parsedResult,
      parseError,
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// 2) Salary range estimation — JD scan → BA Entgeltatlas → AI fallback
// ─────────────────────────────────────────────────────────────────────────────

// ── JD salary text scanner ────────────────────────────────────────────────

function parseSalaryToken(raw: string): number | null {
  const c = raw.toLowerCase().replace(/[€$\s]/g, "");
  if (c.endsWith("k")) {
    const n = parseFloat(c.slice(0, -1).replace(",", "."));
    return isNaN(n) || n < 10 || n > 500 ? null : Math.round(n * 1000);
  }
  // German thousand separator = ".", English = ","
  const german = parseInt(c.replace(/\./g, "").replace(/,\d{1,2}$/, ""), 10);
  const english = parseInt(c.replace(/,/g, "").replace(/\.\d{1,2}$/, ""), 10);
  for (const n of [german, english]) {
    if (!isNaN(n) && n >= 15000 && n <= 500000) return n;
  }
  return null;
}

function extractSalaryFromJd(text: string): { min: number; max: number } | null {
  const t = text.replace(/ /g, " ");

  // "60 bis 80 TEUR" / "60-80 TEUR"
  const teurM = /(\d{1,3}(?:[.,]\d+)?)\s*(?:bis|–|—|-|to)\s*(\d{1,3}(?:[.,]\d+)?)\s*TEUR/i.exec(t);
  if (teurM) {
    const min = Math.round(parseFloat(teurM[1].replace(",", ".")) * 1000);
    const max = Math.round(parseFloat(teurM[2].replace(",", ".")) * 1000);
    if (min >= 15000 && max >= min) return { min, max };
  }

  // Range: "60.000 – 80.000 €" / "€60,000 to €80,000" / "60k - 80k"
  const RANGE_RE =
    /(?:€\s*)?([\d.]+[kK]?)\s*(?:bis|–|—|-|to)\s*(?:€\s*)?([\d.,]+[kK]?)\s*(?:€|EUR|Euro|Brutto)?/g;
  let m: RegExpExecArray | null;
  while ((m = RANGE_RE.exec(t)) !== null) {
    const min = parseSalaryToken(m[1]);
    const max = parseSalaryToken(m[2]);
    if (min && max && max > min && max - min < 150000) return { min, max };
  }

  // Single value with direction: "bis zu 80.000 €" or "ab 60.000 EUR"
  const SINGLE_RE =
    /(?:bis\s+zu|up\s+to|max(?:imal)?\.?)\s+(?:€\s*)?([\d.,]+[kK]?)\s*(?:€|EUR)?|(?:\bab\b|\bvon\b|from|starting(?:\s+(?:at|from))?)\s+(?:€\s*)?([\d.,]+[kK]?)\s*(?:€|EUR)?/i;
  const sm = SINGLE_RE.exec(t);
  if (sm) {
    const raw = sm[1] ?? sm[2];
    const val = parseSalaryToken(raw);
    if (val) {
      return /bis\s+zu|up\s+to|max/i.test(sm[0])
        ? { min: Math.round(val * 0.82), max: val }
        : { min: val, max: Math.round(val * 1.2) };
    }
  }

  return null;
}

// ── Bundesagentur für Arbeit — Entgeltatlas API ───────────────────────────
// Reverse-engineered public endpoints documented at https://entgeltatlas.api.bund.dev/
// No private credentials — these keys are used by the BA's own web app.

const BA_BNET_KEY = "infosysbub-berufenet";
const BA_ENTGELT_KEY = "c4f0d292-9d0f-4763-87dd-d3f9e78fb006";

async function searchBerufenet(keyword: string): Promise<{ name: string; kldb: string } | null> {
  try {
    const url = `https://rest.arbeitsagentur.de/infosysbub/bnet/pc/v1/berufe?suchwoerter=${encodeURIComponent(keyword)}&page=0`;
    const res = await fetch(url, {
      headers: { "X-API-Key": BA_BNET_KEY, Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown>;
    const berufe = (json.berufe ?? []) as Record<string, unknown>[];
    if (!Array.isArray(berufe) || berufe.length === 0) return null;
    const first = berufe[0];
    const name = String(first.kurzBezeichnung ?? first.bezeichnung ?? "");
    // kldb2010Code arrives as "B 43104" — strip letter prefix to get numeric code
    const raw = String(first.kldb2010Code ?? first.kldb2010 ?? "");
    const kldb = raw.replace(/^[A-Za-z]\s*/, "").replace(/\s/g, "");
    if (!kldb || !/^\d{3,5}$/.test(kldb)) return null;
    return { name, kldb };
  } catch {
    return null;
  }
}

async function fetchEntgelt(
  kldb: string,
  level: number,
): Promise<{ q1: number; median: number; q3: number } | null> {
  try {
    const l = Math.min(4, Math.max(1, level));
    const url = `https://rest.arbeitsagentur.de/infosysbub/entgeltatlas/pc/v1/entgelte/${kldb}?l=${l}&r=1&a=1&b=1&g=1`;
    const res = await fetch(url, {
      headers: { "X-API-Key": BA_ENTGELT_KEY, Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown>;

    // Response may be wrapped under "entgeltatlas" array or a direct object
    const item = (() => {
      const arr = (json.entgeltatlas ?? json.data ?? null) as unknown[] | null;
      if (Array.isArray(arr) && arr.length > 0) return arr[0] as Record<string, unknown>;
      return json;
    })();

    const num = (...keys: string[]) => {
      for (const k of keys) {
        const v = (item as Record<string, unknown>)[k];
        if (typeof v === "number" && v > 100) return v; // sanity: monthly salary > 100 EUR
      }
      return 0;
    };

    // Field names confirmed by community reverse-engineering (entgeltatlas.api.bund.dev)
    const median = num("medianEntgelt", "median", "p50", "p50Entgelt", "zentralwert");
    if (!median) return null;
    const q1 = num("q1", "p25", "quartil1", "p25Entgelt") || Math.round(median * 0.78);
    const q3 = num("q3", "p75", "quartil3", "p75Entgelt") || Math.round(median * 1.28);
    return { q1, median, q3 };
  } catch {
    return null;
  }
}

// ── Types ─────────────────────────────────────────────────────────────────

export type SalaryResult = {
  min: number;
  max: number;
  currency: string;
  period: "year" | "month";
  confidence: "low" | "medium" | "high";
  factors: string[];
  source: "jd" | "entgeltatlas" | "ai";
  entgeltatlas?: {
    median: number; // annual gross EUR
    q1: number; // annual gross EUR (25th percentile)
    q3: number; // annual gross EUR (75th percentile)
    beruf: string; // matched German profession name from BERUFENET
  };
};

export const estimateSalary = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as {
      title?: unknown;
      company?: unknown;
      jobDescription?: unknown;
      lang?: unknown;
    };
    if (typeof v.jobDescription !== "string" || v.jobDescription.trim().length < 30) {
      throw new Error("A job description (min 30 characters) is required.");
    }
    return {
      title: typeof v.title === "string" ? v.title.slice(0, 200) : "",
      company: typeof v.company === "string" ? v.company.slice(0, 120) : "",
      jobDescription: v.jobDescription.trim().slice(0, 12000),
      lang: (v.lang === "DE" ? "DE" : "EN") as "EN" | "DE",
    };
  })
  .handler(async ({ data }): Promise<SalaryResult> => {
    // ── Step 1: scan the JD text for an explicitly stated salary ──────────
    const jdSalary = extractSalaryFromJd(data.jobDescription);
    if (jdSalary) {
      return {
        ...jdSalary,
        currency: "EUR",
        period: "year",
        confidence: "high",
        factors:
          data.lang === "DE"
            ? ["Direkt in der Stellenbeschreibung angegeben"]
            : ["Found directly in the job description"],
        source: "jd",
      };
    }

    // ── Step 2: AI call — classify profession + produce fallback estimate ─
    const isDE = data.lang === "DE";
    const system =
      `You are a compensation specialist for the German job market. Given a job title and description, return JSON with:\n` +
      `- "berufDE": closest German profession term for BA BERUFENET search (e.g. "Softwareentwickler", "Wirtschaftsprüfer")\n` +
      `- "anforderungsniveau": qualification level 1–4 (1=Helfer, 2=Fachkraft, 3=Spezialist, 4=Experte)\n` +
      `- "aiMin": estimated minimum annual gross salary EUR (integer)\n` +
      `- "aiMax": estimated maximum annual gross salary EUR (integer)\n` +
      `- "confidence": "low"|"medium"|"high"\n` +
      `- "factors": up to 4 short strings in ${isDE ? "German" : "English"} naming the salary drivers\n` +
      `Return ONLY valid JSON. No prose outside JSON.`;

    const userMessage = `Job Title: ${data.title || "Unknown"}\nCompany: ${data.company || "Unknown"}\n\nJob Description:\n${data.jobDescription.slice(0, 6000)}`;

    type AiClass = {
      berufDE: string;
      anforderungsniveau: number;
      aiMin: number;
      aiMax: number;
      confidence: string;
      factors: string[];
    };
    let classification: AiClass | null = null;

    try {
      const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;
      let raw = "";
      if (mistralApiKey) {
        const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${mistralApiKey}` },
          body: JSON.stringify({
            model: "mistral-small-latest",
            messages: [
              { role: "system", content: system },
              { role: "user", content: userMessage },
            ],
            response_format: { type: "json_object" },
          }),
        });
        if (res.ok) raw = ((await res.json()) as any).choices?.[0]?.message?.content ?? "";
      } else {
        raw = await callGateway([
          { role: "system", content: system },
          { role: "user", content: userMessage },
        ]);
      }
      if (raw) classification = safeParse<AiClass>(raw);
    } catch {
      /* fall through to AI-only fallback */
    }

    // ── Step 3: BA Entgeltatlas lookup using the classified profession ─────
    let entgeltData: { q1: number; median: number; q3: number } | null = null;
    let berufName = "";
    if (classification?.berufDE) {
      const bnet = await searchBerufenet(classification.berufDE);
      if (bnet) {
        berufName = bnet.name;
        const level = Math.min(4, Math.max(1, Math.round(classification.anforderungsniveau ?? 2)));
        entgeltData = await fetchEntgelt(bnet.kldb, level);
      }
    }

    // ── Step 4: return Entgeltatlas result if available, else AI fallback ─
    const factors = (classification?.factors ?? []).slice(0, 4).map((f) => String(f).slice(0, 80));
    const confidence = (["low", "medium", "high"] as const).includes(
      classification?.confidence as never,
    )
      ? (classification!.confidence as "low" | "medium" | "high")
      : "medium";

    if (entgeltData) {
      // BA Entgeltatlas reports monthly gross → ×12 for annual
      const q1 = entgeltData.q1 * 12;
      const median = entgeltData.median * 12;
      const q3 = entgeltData.q3 * 12;
      return {
        min: q1,
        max: q3,
        currency: "EUR",
        period: "year",
        confidence: "high",
        factors,
        source: "entgeltatlas",
        entgeltatlas: { median, q1, q3, beruf: berufName },
      };
    }

    return {
      min: Math.max(0, Math.round(classification?.aiMin ?? 0)),
      max: Math.max(0, Math.round(classification?.aiMax ?? 0)),
      currency: "EUR",
      period: "year",
      confidence,
      factors,
      source: "ai",
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// 3) Course recommendations for ATS skill gaps
// ─────────────────────────────────────────────────────────────────────────────

export type CourseRec = {
  skill: string;
  certName?: string; // e.g. "Microsoft PL-300: Power BI Data Analyst"
  searchQuery: string; // optimised query for certification/exam-prep courses
  platforms: string[]; // subset of the allowed-platforms list
};

const ALLOWED_PLATFORMS = [
  "Udemy",
  "Coursera",
  "LinkedIn Learning",
  "Pluralsight",
  "edX",
  "DataCamp",
  "freeCodeCamp",
  "Codecademy",
  "Microsoft Learn",
  "Google Cloud Training",
  "A Cloud Guru",
  "HubSpot Academy",
  "Trailhead",
  "Google Skillshop",
  "SAP Learning Hub",
  "MongoDB University",
  "Redis University",
  "TryHackMe",
  "Hack The Box Academy",
  "Interaction Design Foundation",
  "dbt Learn",
  "Kaggle",
  "Linux Foundation",
  "Scrum.org",
  "Atlassian University",
  "Oracle University",
  "Adobe eLearning",
].join(", ");

export const suggestCourses = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as { missing?: unknown };
    if (!Array.isArray(v.missing) || v.missing.length === 0) {
      throw new Error("missing skills array required");
    }
    return { missing: (v.missing as unknown[]).slice(0, 10).map((s) => String(s).slice(0, 80)) };
  })
  .handler(async ({ data }): Promise<CourseRec[]> => {
    const system =
      "You are an expert career advisor and learning coach specialising in professional certifications and online courses. " +
      "Given a list of missing skills from a resume ATS analysis, for each skill you MUST return: " +
      '(1) certName – the single most relevant industry certification including its exam code, e.g. "Microsoft PL-300: Power BI Data Analyst", or omit if none exists; ' +
      "(2) searchQuery – a precise search query optimised for finding certification exam-prep or training courses on Udemy (include the exam code when a cert exists); " +
      "(3) platforms – an array of 3–5 platform names from the allowed list that are MOST relevant for learning this skill. " +
      `Allowed platforms: ${ALLOWED_PLATFORMS}. ` +
      'Return ONLY valid JSON object: {"courses":[{"skill":string,"certName"?:string,"searchQuery":string,"platforms":string[]}]}. No prose outside JSON.';

    const userMessage = `Missing skills: ${data.missing.join(", ")}`;
    const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;

    let raw = "";
    if (mistralApiKey) {
      const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${mistralApiKey}` },
        body: JSON.stringify({
          model: "mistral-small-latest",
          messages: [
            { role: "system", content: system },
            { role: "user", content: userMessage },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Mistral course suggestions failed (${res.status}): ${text.slice(0, 200)}`);
      }
      const json = (await res.json()) as any;
      raw = json.choices?.[0]?.message?.content ?? "";
    } else {
      raw = await callGateway([
        { role: "system", content: system },
        { role: "user", content: userMessage },
      ]);
    }

    const parsed = safeParse<{ courses?: CourseRec[] } | CourseRec[]>(raw);
    const list: CourseRec[] = Array.isArray(parsed) ? parsed : ((parsed as any).courses ?? []);
    return list
      .filter((r) => r && typeof r.skill === "string" && typeof r.searchQuery === "string")
      .map((r) => ({
        skill: String(r.skill).slice(0, 80),
        certName: r.certName ? String(r.certName).slice(0, 120) : undefined,
        searchQuery: String(r.searchQuery).slice(0, 120),
        platforms: Array.isArray(r.platforms)
          ? r.platforms.filter((p) => typeof p === "string").slice(0, 5)
          : [],
      }));
  });

// ─────────────────────────────────────────────────────────────────────────────
// 3) Cover-letter optimization
// ─────────────────────────────────────────────────────────────────────────────

export type CoverLetterResult = {
  letter: string;
  candidateName?: string;
  candidateEmail?: string;
  candidatePhone?: string;
  candidateAddress?: string;
};

export const generateCoverLetter = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as {
      jobDescription?: unknown;
      mode?: unknown;
      lang?: unknown;
      company?: unknown;
      role?: unknown;
      resume?: unknown;
      coverLetter?: unknown;
      refine?: unknown;
    };
    if (typeof v.jobDescription !== "string" || v.jobDescription.trim().length < 30) {
      throw new Error("A job description (min 30 characters) is required.");
    }
    const mode = v.mode === "modern" || v.mode === "match" || v.mode === "story" ? v.mode : "din";
    const lang = v.lang === "DE" ? "DE" : "EN";
    return {
      jobDescription: v.jobDescription.trim().slice(0, 12000),
      mode: mode as "din" | "modern" | "match" | "story",
      lang: lang as "EN" | "DE",
      company: typeof v.company === "string" ? v.company.slice(0, 120) : "",
      role: typeof v.role === "string" ? v.role.slice(0, 200) : "",
      refine: typeof v.refine === "string" ? v.refine.slice(0, 500) : "",
      resume: v.resume ? fileValidator(v.resume) : null,
      coverLetter: v.coverLetter ? fileValidator(v.coverLetter) : null,
    };
  })
  .handler(async ({ data }): Promise<CoverLetterResult> => {
    const isDE = data.lang === "DE";
    const greeting = isDE ? "Sehr geehrte Damen und Herren," : "Dear Hiring Manager,";
    const closing = isDE ? "Mit freundlichen Grüßen" : "With best regards,";
    const subjectLabel = isDE ? "Betreff:" : "Subject:";

    const modeGuide: Record<"din" | "modern" | "match" | "story", string> = {
      din: `Formal DIN 5008-style tone. Start directly with the '${subjectLabel}' line, then '${greeting}', then 3-4 body paragraphs, then '${closing}'.`,
      modern: `Modern, warm tone. Start directly with '${greeting}', then short paragraphs and a bullet list of 3 strongest achievements, then '${closing}'.`,
      match: `Pure ATS-optimization mode: mirror keywords from the job description naturally in 3 short paragraphs. Open with '${greeting}' and close with '${closing}'.`,
      story: `Narrative storytelling tone. Start directly with an engaging hook or personal anecdote related to the job, followed by '${greeting}', then weave the candidate's achievements into a compelling narrative flow without rigid structures, closing with '${closing}'.`,
    };

    const system =
      `You are a senior career copywriter. Generate a cover letter that is truthful and grounded in the candidate's résumé when provided. ` +
      `CRITICAL LANGUAGE RULE: The ENTIRE letter (greeting, body, closing, subject line, date, every single word) MUST be written in ${isDE ? "GERMAN (Deutsch)" : "ENGLISH"}. Never mix languages, regardless of the language of the job description, résumé, or existing cover letter. ` +
      (isDE
        ? `Use German conventions: greeting "${greeting}", closing "${closing}", date format like "15. März 2026". `
        : `Use English conventions: greeting "${greeting}", closing "${closing}", date format like "March 15, 2026". `) +
      `Mode: ${modeGuide[data.mode]} ` +
      (data.coverLetter
        ? `EXISTING COVER LETTER PROVIDED (KEY REFERENCE): You MUST read the attached existing cover letter carefully and use it as your PRIMARY REFERENCE and baseline for the new letter. Keep the candidate's core anecdotes, achievements, metrics, tone, and personal motivation EXACTLY as written there. Your job is ONLY to adapt this existing letter to better fit the specific job description, tighten wordiness, fix grammar, or translate to ${isDE ? "German" : "English"}. Do NOT hallucinate or invent new achievements. Do NOT write a generic letter from scratch. If the existing letter has a strong section, keep its substance intact! `
        : "") +
      `Do NOT invent employers, degrees, certifications or metrics that aren't in the source materials. ` +
      `CONTENT FOCUS: This is a COVER LETTER, not a résumé. Do NOT list every job, education entry, or skill from the CV. Use the CV only as evidence to support 2-3 strong claims that match THIS job's requirements. Center the letter on motivation, fit, and the value the candidate brings, not a career history recap. ` +
      `LENGTH: Strictly fit on ONE A4 page. Aim for 220-320 words total (3-4 short paragraphs). Be concrete and concise. No bullet lists unless mode="modern" explicitly calls for them, and even then keep to 3 short bullets max. ` +
      `STYLE RULES (HARD): Never use the em-dash character "—" (U+2014) or the en-dash "–" (U+2013) anywhere in the letter. Use a comma, period, colon, semicolon, or parentheses instead. Avoid clichéd AI phrasing such as "in today's fast-paced world", "I am thrilled", "leverage synergies", "passionate about". Write like a thoughtful human professional, not a chatbot. ` +
      `OUTPUT STRUCTURE (HARD): Do NOT include any of the following in the letter text — they are rendered separately by the PDF template: sender name, sender address, sender phone/email, recipient company name, recipient address, "Personalabteilung"/"Hiring Team" line, place-and-date line, or any standalone date. Begin the output directly with the subject line (Betreff/Subject), then the greeting, body, and closing. Do NOT append the candidate's name at the very end of the letter text (we will render the signature ourselves). ` +
      `Also, extract the candidate's personal details from the resume or existing cover letter (if available). ` +
      `Return ONLY valid JSON: {"letter": string, "candidateName": string, "candidateEmail": string, "candidatePhone": string, "candidateAddress": string}. If a detail is not found, leave it empty.`;

    const userParts: ContentPart[] = [];
    userParts.push({
      type: "text",
      text: `JOB DESCRIPTION (Company: ${data.company || "Unknown"}, Role: ${data.role || "Unknown"}):\n${data.jobDescription}`,
    });

    if (data.resume) {
      const isPdf = data.resume.mimeType === "application/pdf" || /\.pdf$/i.test(data.resume.name);
      let text = "";
      if (isPdf) {
        text = await extractTextFromPdf(data.resume.data);
      } else {
        text = decodeBase64Text(data.resume.data);
      }
      if (text.trim().length > 20) {
        userParts.push({
          type: "text",
          text: `\n\nCANDIDATE RÉSUMÉ (background evidence only):\n${text}`,
        });
      } else {
        userParts.push(
          ...buildFilePart(data.resume, "\n\nCANDIDATE RÉSUMÉ (background evidence only)"),
        );
      }
    }

    if (data.coverLetter) {
      const isPdf =
        data.coverLetter.mimeType === "application/pdf" || /\.pdf$/i.test(data.coverLetter.name);
      let text = "";
      if (isPdf) {
        text = await extractTextFromPdf(data.coverLetter.data);
      } else {
        text = decodeBase64Text(data.coverLetter.data);
      }
      if (text.trim().length > 20) {
        userParts.push({
          type: "text",
          text: `\n\nEXISTING COVER LETTER — READ THIS CAREFULLY AND PRESERVE ITS VOICE & SPECIFIC CONTENT:\n${text}`,
        });
      } else {
        userParts.push(
          ...buildFilePart(
            data.coverLetter,
            "\n\nEXISTING COVER LETTER — READ THIS CAREFULLY AND PRESERVE ITS VOICE & SPECIFIC CONTENT",
          ),
        );
      }
    }

    if (data.refine)
      userParts.push({
        type: "text",
        text: `\n\nADDITIONAL REFINEMENT INSTRUCTIONS:\n${data.refine}`,
      });

    const raw = await callGateway([
      { role: "system", content: system },
      { role: "user", content: userParts },
    ]);
    const parsed = safeParse<CoverLetterResult>(raw);
    // Safety net: strip em-dashes / en-dashes that the model may still emit despite the system rule.
    const cleaned = String(parsed.letter ?? "")
      .replace(/\s*[—–]\s*/g, ", ") // " — " → ", "
      .replace(/,\s*,/g, ",") // collapse accidental double commas
      .slice(0, 8000);
    return {
      letter: cleaned,
      candidateName: parsed.candidateName,
      candidateEmail: parsed.candidateEmail,
      candidatePhone: parsed.candidatePhone,
      candidateAddress: parsed.candidateAddress,
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// 3) CV Translation and Adaptation (English <-> German)
// ─────────────────────────────────────────────────────────────────────────────

export interface CVStructure {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    website?: string;
  };
  professionalSummary: string;
  workExperience: {
    company: string;
    position: string;
    location?: string;
    startDate: string;
    endDate: string;
    highlights: string[];
  }[];
  education: {
    institution: string;
    degree: string;
    location?: string;
    startDate: string;
    endDate: string;
    grade?: string;
  }[];
  skills: {
    category: string;
    items: string[];
  }[];
  languages: {
    language: string;
    proficiency: string;
  }[];
}

/** Polyfill browser DOM APIs required by pdfjs-dist in serverless/Node environments */
function ensureDomPolyfills() {
  if (typeof globalThis === "undefined") return;
  if (typeof (globalThis as any).DOMMatrix === "undefined") {
    (globalThis as any).DOMMatrix = class DOMMatrix {
      a = 1;
      b = 0;
      c = 0;
      d = 1;
      e = 0;
      f = 0;
      m11 = 1;
      m12 = 0;
      m13 = 0;
      m14 = 0;
      m21 = 0;
      m22 = 1;
      m23 = 0;
      m24 = 0;
      m31 = 0;
      m32 = 0;
      m33 = 1;
      m34 = 0;
      m41 = 0;
      m42 = 0;
      m43 = 0;
      m44 = 1;
      is2D = true;
      isIdentity = true;
      constructor(init?: any) {
        if (Array.isArray(init) && init.length >= 6) {
          this.a = this.m11 = init[0];
          this.b = this.m12 = init[1];
          this.c = this.m21 = init[2];
          this.d = this.m22 = init[3];
          this.e = this.m41 = init[4];
          this.f = this.m42 = init[5];
          this.isIdentity = false;
        }
      }
      multiply() {
        return new (globalThis as any).DOMMatrix();
      }
      translate() {
        return new (globalThis as any).DOMMatrix();
      }
      scale() {
        return new (globalThis as any).DOMMatrix();
      }
      rotate() {
        return new (globalThis as any).DOMMatrix();
      }
      inverse() {
        return new (globalThis as any).DOMMatrix();
      }
      transformPoint(p: any) {
        return p || { x: 0, y: 0, z: 0, w: 1 };
      }
      toFloat64Array() {
        return new Float64Array(16);
      }
      static fromMatrix() {
        return new (globalThis as any).DOMMatrix();
      }
      static fromFloat64Array() {
        return new (globalThis as any).DOMMatrix();
      }
    };
  }
  if (typeof (globalThis as any).Path2D === "undefined") {
    (globalThis as any).Path2D = class Path2D {
      addPath() {}
      closePath() {}
      moveTo() {}
      lineTo() {}
      bezierCurveTo() {}
      quadraticCurveTo() {}
      arc() {}
      arcTo() {}
      ellipse() {}
      rect() {}
    };
  }
  if (typeof (globalThis as any).ImageData === "undefined") {
    (globalThis as any).ImageData = class ImageData {
      data: Uint8ClampedArray;
      width: number;
      height: number;
      constructor(w: number, h: number) {
        this.width = w;
        this.height = h;
        this.data = new Uint8ClampedArray(w * h * 4);
      }
    };
  }
}

function cleanPdfMetadata(raw: string): string {
  return raw
    .replace(/%PDF-[0-9.]+/g, " ")
    .replace(/\/([A-Z][a-zA-Z0-9]+)\b/g, " ")
    .replace(
      /\b(obj|endobj|stream|endstream|xref|trailer|startxref|Catalog|Pages|Metadata|StructTreeRoot|MarkInfo|ViewerPreferences|Outlines|OutputIntents|CreationDate|ModDate|Keywords|Author|Producer|Creator|Length|Filter|FlateDecode)\b/gi,
      " ",
    )
    .replace(/\b[0-9]+\s+[0-9]+\s+R\b/g, " ")
    .replace(/<[?][^>]*[?]>/g, " ")
    .replace(/<[a-zA-Z:][^>]*>/g, " ")
    .replace(/<\/[a-zA-Z:]+>/g, " ")
    .replace(/\(D:[0-9T+':]+\)/g, " ")
    .replace(/\([A-Za-z0-9,]+\)/g, (m) => (m.length > 30 ? " " : m))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Heuristic: does the extracted text look like actual human-written resume content
 * rather than raw PDF binary structure / XMP metadata?
 */
function isQualityText(text: string): boolean {
  if (text.trim().length < 40) return false;
  const words = text.split(/\s+/);
  if (words.length < 10) return false;
  // Check ratio of real words (3+ alphabetic chars) vs noise tokens
  const realWords = words.filter(
    (w) => /^[a-zA-ZäöüÄÖÜßéèêàâôûîïçñ\-']+$/.test(w) && w.length >= 3,
  );
  const ratio = realWords.length / words.length;
  if (ratio < 0.25) return false;
  // Reject if dominated by PDF structural tokens
  const pdfNoise = (
    text.match(
      /\b(obj|endobj|stream|endstream|xref|Catalog|StructTreeRoot|MarkInfo|FlateDecode|pdfjs|xpacket)\b/gi,
    ) || []
  ).length;
  if (pdfNoise > 5) return false;
  // Reject if dominated by XML tags
  const xmlTags = (text.match(/<[a-zA-Z][^>]*>/g) || []).length;
  if (xmlTags > 10) return false;
  return true;
}

export async function extractTextFromPdf(dataBase64: string): Promise<string> {
  const buffer = Buffer.from(dataBase64, "base64");

  // Strategy 1: Use unpdf (lightweight, platform-agnostic serverless pdf text extractor)
  try {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    if (isQualityText(text || "")) return text || "";
    console.warn("unpdf extracted text failed quality check, length:", (text || "").length);
  } catch (e) {
    console.warn("unpdf extraction failed:", e);
  }

  // Strategy 2: Fall back to pdf-parse (may work in some runtimes)
  try {
    const pdfModule = await import("pdf-parse");
    let text = "";
    if (pdfModule.PDFParse) {
      const parser = new pdfModule.PDFParse(new Uint8Array(buffer));
      const result = await parser.getText();
      text = result.text || "";
    } else {
      const pdfParser = (pdfModule as any).default || (pdfModule as any);
      const result = await pdfParser(buffer);
      text = result.text || "";
    }
    if (isQualityText(text)) return text;
  } catch (e) {
    console.warn("pdf-parse fallback also failed:", e);
  }

  // Strategy 3: Binary regex extraction for compressed PDFs (last resort)
  try {
    const raw = buffer.toString("binary");
    const matches = raw.match(/\(([^()\\]|\\[\s\S])*\)\s*T[jJ]/g) || [];
    const extracted = matches
      .map((m) =>
        m
          .replace(/^\(/, "")
          .replace(/\)\s*T[jJ]$/, "")
          .replace(/\\([()])/g, "$1"),
      )
      .filter((s) => s.trim().length > 1)
      .join(" ");
    const cleaned = cleanPdfMetadata(extracted);
    if (isQualityText(cleaned)) return cleaned;

    const printable = raw.replace(/[^\x20-\x7E\n\r\t]/g, " ");
    const words = printable.split(/\s+/).filter((w) => w.length > 2 && /[a-zA-Z]/.test(w));
    const cleaned2 = cleanPdfMetadata(words.join(" ")).slice(0, 15000);
    if (isQualityText(cleaned2)) return cleaned2;
  } catch {
    // silently fail
  }

  return "";
}

export function decodeBase64Text(dataBase64: string): string {
  try {
    return atob(dataBase64);
  } catch {
    return Buffer.from(dataBase64, "base64").toString("utf8");
  }
}

export const translateCv = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as { file?: unknown; targetLang?: unknown };
    if (!v.file) {
      throw new Error("A CV file is required.");
    }
    const targetLang = v.targetLang === "DE" ? "DE" : "EN";
    return {
      file: fileValidator(v.file),
      targetLang,
    };
  })
  .handler(async ({ data }): Promise<CVStructure> => {
    let rawText = "";
    try {
      if (data.file.mimeType === "application/pdf" || /\.pdf$/i.test(data.file.name)) {
        rawText = await extractTextFromPdf(data.file.data);
      } else {
        rawText = decodeBase64Text(data.file.data);
      }
    } catch (e) {
      console.warn(
        "PDF extraction failed in translateCv, falling back to callGateway native file upload:",
        e,
      );
    }

    const isDE = data.targetLang === "DE";

    const system =
      "You are an expert resume translator and localization assistant. " +
      `Translate and adapt the provided unstructured CV text into professional ${isDE ? "German (Deutsch)" : "English"}. ` +
      `You MUST respond with a valid JSON object matching the following structure: \n` +
      `{\n` +
      `  "personalInfo": {\n` +
      `    "fullName": "Candidate full name",\n` +
      `    "email": "Candidate email",\n` +
      `    "phone": "Candidate phone",\n` +
      `    "address": "Candidate address",\n` +
      `    "website": "Candidate website URL or empty string"\n` +
      `  },\n` +
      `  "professionalSummary": "A concise professional summary aligned with target market standard (Lebenslauf style for German, Resume style for English)",\n` +
      `  "workExperience": [\n` +
      `    {\n` +
      `      "company": "Company Name",\n` +
      `      "position": "Job Title",\n` +
      `      "location": "Location or empty string",\n` +
      `      "startDate": "Start date (e.g. Month Year)",\n` +
      `      "endDate": "End date (e.g. Month Year or Present/Heute)",\n` +
      `      "highlights": ["Key achievement or bullet point (3-5 items maximum)"]\n` +
      `    }\n` +
      `  ],\n` +
      `  "education": [\n` +
      `    {\n` +
      `      "institution": "University / school name",\n` +
      `      "degree": "Degree name / Field of study",\n` +
      `      "location": "Location or empty string",\n` +
      `      "startDate": "Start date",\n` +
      `      "endDate": "End date",\n` +
      `      "grade": "Grade / GPA or empty string"\n` +
      `    }\n` +
      `  ],\n` +
      `  "skills": [\n` +
      `    {\n` +
      `      "category": "Skill category (e.g. Tech Stack, Languages, Tools)",\n` +
      `      "items": ["Skill item"]\n` +
      `    }\n` +
      `  ],\n` +
      `  "languages": [\n` +
      `    {\n` +
      `      "language": "Language name",\n` +
      `      "proficiency": "Proficiency level (e.g. Native / Fluent / B2)"\n` +
      `    }\n` +
      `  ]\n` +
      `}\n\n` +
      `Tone & Translation Standards:\n` +
      (isDE
        ? `- Translate the CV into German (Deutsch). Adapt titles, terms, and descriptions to German recruitment standards (Lebenslauf conventions). Use professional terminology. Use "Heute" for current jobs.\n`
        : `- Translate the CV into English. Adapt terms and descriptions to standard English Resume conventions. Start job bullet points with strong active verbs (e.g. "implemented", "managed"). Use "Present" for current jobs.\n`) +
      `- Strictly preserve factual information like dates, grades, company names, and university names. Do NOT invent or assume any qualifications, credentials, or metrics. If details like website or grade are not present in the CV text, set them to empty strings. Do not write markdown blocks or text outside the JSON output.`;

    const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;

    let rawResponse = "";

    // Prioritize Mistral AI if key is configured and rawText extracted
    if (mistralApiKey && rawText.trim()) {
      try {
        const url = "https://api.mistral.ai/v1/chat/completions";
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${mistralApiKey}`,
          },
          body: JSON.stringify({
            model: "mistral-small-latest",
            messages: [
              { role: "system", content: system },
              {
                role: "user",
                content: `Here is the raw CV text to translate/adapt:\n\n${rawText}`,
              },
            ],
            response_format: { type: "json_object" },
          }),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`Mistral API ${res.status}: ${text.slice(0, 250)}`);
        }

        const json = (await res.json()) as any;
        rawResponse = json.choices?.[0]?.message?.content || "";
      } catch (e) {
        console.error("Mistral CV translate error, falling back to callGateway:", e);
        const userContent: ContentPart[] = rawText.trim()
          ? [{ type: "text", text: `Here is the raw CV text to translate/adapt:\n\n${rawText}` }]
          : buildFilePart(data.file, "CV");
        rawResponse = await callGateway([
          { role: "system", content: system },
          { role: "user", content: userContent },
        ]);
      }
    } else {
      // Use general callGateway (handles native PDF file payloads)
      const userContent: ContentPart[] = rawText.trim()
        ? [{ type: "text", text: `Here is the raw CV text to translate/adapt:\n\n${rawText}` }]
        : buildFilePart(data.file, "CV");
      rawResponse = await callGateway([
        { role: "system", content: system },
        { role: "user", content: userContent },
      ]);
    }

    const parsed = safeParse<CVStructure>(rawResponse);
    return parsed;
  });
