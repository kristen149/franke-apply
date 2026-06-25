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

function buildFilePart(file: UploadedFile, label: string): ContentPart[] {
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

async function callGateway(messages: { role: string; content: ContentPart[] | string }[]): Promise<string> {
  const apiKey = process.env.LOVABLE_API_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  const openaiApiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
  const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;

  if (!apiKey && !geminiApiKey && !openaiApiKey && !mistralApiKey) {
    throw new Error(
      "No AI API key is configured. Please configure LOVABLE_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY, or MISTRAL_API_KEY in your local .env file."
    );
  }

  // 1) Use native Google Gemini API if GEMINI_API_KEY is provided
  if (geminiApiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${geminiApiKey}`;


    // Extract system instruction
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

    // Convert messages for Gemini (native API supports direct base64 PDF upload!)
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
  }

  // 2) Use OpenAI API if OPENAI_API_KEY is provided
  if (openaiApiKey) {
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
          textContent += `[File Attached: ${p.file.filename} (PDF format. Note: direct PDF parsing is not supported on this endpoint. Please upload a plain text resume or use a Gemini API key for native PDF parsing)]\n`;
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
  }

  // 3) Use Mistral API if MISTRAL_API_KEY is provided
  if (mistralApiKey) {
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
          textContent += `[File Attached: ${p.file.filename} (PDF format. Note: direct PDF parsing is not supported on this endpoint. Please upload a plain text resume or use a Gemini API key for native PDF parsing)]\n`;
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
        model: "mistral-large-latest",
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
  }

  // 4) Fall back to the default Lovable AI Gateway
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

  if (res.status === 429) throw new Error("Lovable AI rate limit reached. Try again in a minute.");
  if (res.status === 402) throw new Error("Lovable AI credits exhausted. Add credits in Settings → Plans & credits.");
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Lovable AI ${res.status}: ${text.slice(0, 250)}`);
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty AI response");
  return content;
}

function safeParse<T>(raw: string): T {
  // Strip optional markdown fences
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  return JSON.parse(cleaned) as T;
}

const fileValidator = (f: unknown): UploadedFile => {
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
  score: number;            // 0–100
  matched: string[];
  missing: string[];
  summary: string;          // short, 2-3 sentence advisory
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
      "You are an ATS (Applicant Tracking System) analyzer. " +
      "Compare a candidate's résumé against a job description and produce a strict, evidence-based match score. " +
      'Return ONLY valid JSON of the shape: {"score": number 0-100, "matched": string[], "missing": string[], "summary": string}. ' +
      'matched = key skills/keywords found in BOTH résumé and JD (max 12, deduplicated). ' +
      'missing = important skills/keywords required by the JD but absent from the résumé (max 10). ' +
      `summary = 2-3 concise sentences of advice written in ${isDE ? "GERMAN (Deutsch)" : "ENGLISH"}. No prose outside JSON.`;

    const userParts: ContentPart[] = [
      ...buildFilePart(data.resume, "RÉSUMÉ"),
      { type: "text", text: `\n\nJOB DESCRIPTION:\n${data.jobDescription}` },
    ];

    const raw = await callGateway([
      { role: "system", content: system },
      { role: "user", content: userParts },
    ]);
    const parsed = safeParse<AtsResult>(raw);
    return {
      score: Math.max(0, Math.min(100, Math.round(parsed.score ?? 0))),
      matched: (parsed.matched ?? []).slice(0, 12).map((s) => String(s).slice(0, 60)),
      missing: (parsed.missing ?? []).slice(0, 10).map((s) => String(s).slice(0, 60)),
      summary: String(parsed.summary ?? "").slice(0, 800),
    };
  });

// ─────────────────────────────────────────────────────────────────────────────
// 2) Cover-letter optimization
// ─────────────────────────────────────────────────────────────────────────────

export type CoverLetterResult = { letter: string };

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
    const mode = v.mode === "modern" || v.mode === "match" ? v.mode : "din";
    const lang = v.lang === "DE" ? "DE" : "EN";
    return {
      jobDescription: v.jobDescription.trim().slice(0, 12000),
      mode: mode as "din" | "modern" | "match",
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

    const modeGuide: Record<"din" | "modern" | "match", string> = {
      din:
        `Formal DIN 5008-style tone. Start directly with the '${subjectLabel}' line, then '${greeting}', then 3-4 body paragraphs, then '${closing}' and the candidate's name on a new line.`,
      modern:
        `Modern, warm tone. Start directly with '${greeting}', then short paragraphs and a bullet list of 3 strongest achievements, then '${closing}'.`,
      match:
        `Pure ATS-optimization mode: mirror keywords from the job description naturally in 3 short paragraphs. Open with '${greeting}' and close with '${closing}'.`,
    };

    const system =
      `You are a senior career copywriter. Generate a cover letter that is truthful and grounded in the candidate's résumé when provided. ` +
      `CRITICAL LANGUAGE RULE: The ENTIRE letter (greeting, body, closing, subject line, date, every single word) MUST be written in ${isDE ? "GERMAN (Deutsch)" : "ENGLISH"}. Never mix languages, regardless of the language of the job description, résumé, or existing cover letter. ` +
      (isDE
        ? `Use German conventions: greeting "${greeting}", closing "${closing}", date format like "15. März 2026". `
        : `Use English conventions: greeting "${greeting}", closing "${closing}", date format like "March 15, 2026". `) +
      `Mode: ${modeGuide[data.mode]} ` +
      (data.coverLetter
        ? `EXISTING COVER LETTER PROVIDED: You MUST read the attached existing cover letter carefully and use it as the PRIMARY source for tone, voice, sentence rhythm, and the candidate's own phrasing. Preserve specific anecdotes, achievements, numbers, and personal motivation already written there. Rewrite ONLY to (a) sharpen alignment with this job's requirements, (b) tighten wordy passages, (c) fix grammar, and (d) translate into ${isDE ? "German" : "English"} if it is in another language. Do not throw the existing letter away and write a generic one; if a section is already strong, keep its substance. `
        : "") +
      `Do NOT invent employers, degrees, certifications or metrics that aren't in the source materials. ` +
      `CONTENT FOCUS: This is a COVER LETTER, not a résumé. Do NOT list every job, education entry, or skill from the CV. Use the CV only as evidence to support 2-3 strong claims that match THIS job's requirements. Center the letter on motivation, fit, and the value the candidate brings, not a career history recap. ` +
      `LENGTH: Strictly fit on ONE A4 page. Aim for 220-320 words total (3-4 short paragraphs). Be concrete and concise. No bullet lists unless mode="modern" explicitly calls for them, and even then keep to 3 short bullets max. ` +
      `STYLE RULES (HARD): Never use the em-dash character "—" (U+2014) or the en-dash "–" (U+2013) anywhere in the letter. Use a comma, period, colon, semicolon, or parentheses instead. Avoid clichéd AI phrasing such as "in today's fast-paced world", "I am thrilled", "leverage synergies", "passionate about". Write like a thoughtful human professional, not a chatbot. ` +
      `OUTPUT STRUCTURE (HARD): Do NOT include any of the following in the letter — they are rendered separately by the PDF template: sender name, sender address, sender phone/email, recipient company name, recipient address, "Personalabteilung"/"Hiring Team" line, place-and-date line (e.g. "Nürnberg, 22. Mai 2024" or "Munich, March 15, 2026"), or any standalone date. Begin the output directly with the subject line (Betreff/Subject), then the greeting, body, closing, and the candidate's name. Nothing else above or below. ` +
      `Return ONLY valid JSON: {"letter": string}. The letter field contains the full plain-text letter with real line breaks.`;

    const userParts: ContentPart[] = [];
    userParts.push({
      type: "text",
      text: `JOB DESCRIPTION (Company: ${data.company || "Unknown"}, Role: ${data.role || "Unknown"}):\n${data.jobDescription}`,
    });
    if (data.resume) userParts.push(...buildFilePart(data.resume, "\n\nCANDIDATE RÉSUMÉ (background evidence only)"));
    if (data.coverLetter) userParts.push(...buildFilePart(data.coverLetter, "\n\nEXISTING COVER LETTER — READ THIS CAREFULLY AND PRESERVE ITS VOICE & SPECIFIC CONTENT"));
    if (data.refine) userParts.push({ type: "text", text: `\n\nADDITIONAL REFINEMENT INSTRUCTIONS:\n${data.refine}` });

    const raw = await callGateway([
      { role: "system", content: system },
      { role: "user", content: userParts },
    ]);
    const parsed = safeParse<CoverLetterResult>(raw);
    // Safety net: strip em-dashes / en-dashes that the model may still emit despite the system rule.
    const cleaned = String(parsed.letter ?? "")
      .replace(/\s*[—–]\s*/g, ", ")  // " — " → ", "
      .replace(/,\s*,/g, ",")         // collapse accidental double commas
      .slice(0, 8000);
    return { letter: cleaned };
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

async function extractTextFromPdf(dataBase64: string): Promise<string> {
  try {
    const pdfModule = await import("pdf-parse");
    const buffer = Buffer.from(dataBase64, "base64");
    
    // Check if the modern class-based interface (2.x) is present
    if (pdfModule.PDFParse) {
      const parser = new pdfModule.PDFParse(new Uint8Array(buffer));
      const result = await parser.getText();
      return result.text || "";
    } else {
      // Fallback to the classic default function interface (1.x)
      const pdfParser = (pdfModule as any).default || (pdfModule as any);
      const result = await pdfParser(buffer);
      return result.text || "";
    }
  } catch (e) {
    console.error("PDF parse error:", e);
    throw new Error("Failed to parse PDF text. Please ensure it is a valid PDF.");
  }
}

function decodeBase64Text(dataBase64: string): string {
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
    if (data.file.mimeType === "application/pdf" || /\.pdf$/i.test(data.file.name)) {
      rawText = await extractTextFromPdf(data.file.data);
    } else {
      rawText = decodeBase64Text(data.file.data);
    }

    if (!rawText.trim()) {
      throw new Error("Extracted text is empty. Could not read CV content.");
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

    // Prioritize Mistral AI if key is configured
    if (mistralApiKey) {
      try {
        const url = "https://api.mistral.ai/v1/chat/completions";
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${mistralApiKey}`,
          },
          body: JSON.stringify({
            model: "mistral-large-latest",
            messages: [
              { role: "system", content: system },
              { role: "user", content: `Here is the raw CV text to translate/adapt:\n\n${rawText}` }
            ],
            response_format: { type: "json_object" },
          }),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(`Mistral API ${res.status}: ${text.slice(0, 250)}`);
        }

        const json = await res.json() as any;
        rawResponse = json.choices?.[0]?.message?.content || "";
      } catch (e) {
        console.error("Mistral CV translate error, falling back to callGateway:", e);
        // Fall back if Mistral fails
        rawResponse = await callGateway([
          { role: "system", content: system },
          { role: "user", content: `Here is the raw CV text to translate/adapt:\n\n${rawText}` },
        ]);
      }
    } else {
      // Use general callGateway if Mistral key is not present
      rawResponse = await callGateway([
        { role: "system", content: system },
        { role: "user", content: `Here is the raw CV text to translate/adapt:\n\n${rawText}` },
      ]);
    }

    const parsed = safeParse<CVStructure>(rawResponse);
    return parsed;
  });
