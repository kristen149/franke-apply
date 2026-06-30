import { createServerFn } from "@tanstack/react-start";
import { fileValidator, extractTextFromPdf, decodeBase64Text, buildFilePart, callGateway, UploadedFile } from "./aiWorkstation.functions";

export type ParsedEuropassCv = {
  personalInfo: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    address_line: string;
    city: string;
    postal_code: string;
    country: string;
    linkedin_url: string;
  };
  experience: {
    job_title: string;
    company_name: string;
    location: string;
    start_date: string;
    end_date: string | null;
    description: string;
    is_current: boolean;
  }[];
  education: {
    institution_name: string;
    degree: string;
    field_of_study: string;
    start_date: string;
    end_date: string | null;
    is_current: boolean;
  }[];
  skills: {
    skill_name: string;
    proficiency: string;
  }[];
  languages: {
    language_name: string;
    proficiency: string;
  }[];
};

export const parseCvToEuropass = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => {
    const v = (input ?? {}) as { file?: unknown };
    return {
      file: fileValidator(v.file),
    };
  })
  .handler(async ({ data }): Promise<ParsedEuropassCv> => {
    const isPdf = data.file.mimeType === "application/pdf" || /\.pdf$/i.test(data.file.name);
    
    let text = "";
    if (isPdf) {
      text = await extractTextFromPdf(data.file.data);
    } else {
      text = decodeBase64Text(data.file.data);
    }

    const hasCleanText = text.trim().length > 20;

    const systemPrompt = `You are an expert HR data parser. Your job is to extract all information from the provided CV/Résumé and map it strictly into a predefined JSON schema representing a Europass CV profile.
    
CRITICAL RULES:
1. ONLY output valid JSON. No markdown formatting outside of the JSON block. No introductory prose.
2. If a field is missing in the CV, use an empty string "" for strings, or null/empty arrays as appropriate.
3. Dates must be in YYYY-MM-DD format if possible, otherwise guess the best fit, or leave empty string.

JSON SCHEMA:
{
  "personalInfo": {
    "first_name": "string",
    "last_name": "string",
    "email": "string",
    "phone": "string",
    "address_line": "string",
    "city": "string",
    "postal_code": "string",
    "country": "string",
    "linkedin_url": "string"
  },
  "experience": [
    {
      "job_title": "string",
      "company_name": "string",
      "location": "string",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD or null",
      "description": "string (bullet points as plain text)",
      "is_current": boolean
    }
  ],
  "education": [
    {
      "institution_name": "string",
      "degree": "string",
      "field_of_study": "string",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD or null",
      "is_current": boolean
    }
  ],
  "skills": [
    {
      "skill_name": "string",
      "proficiency": "Advanced"
    }
  ],
  "languages": [
    {
      "language_name": "string",
      "proficiency": "B2"
    }
  ]
}`;

    const mistralApiKey = process.env.MISTRAL_API_KEY || process.env.VITE_MISTRAL_API_KEY;
    let rawResult = "";

    if (mistralApiKey && hasCleanText) {
      try {
        const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${mistralApiKey}`,
          },
          body: JSON.stringify({
            model: "mistral-small-latest",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: `Please parse the following CV into the JSON schema:\n\n${text}` }
            ],
            response_format: { type: "json_object" },
          }),
        });
        if (res.ok) {
          const json = await res.json() as any;
          rawResult = json.choices?.[0]?.message?.content || "";
        }
      } catch (e) {
        console.error("Mistral parsing failed:", e);
      }
    }

    if (!rawResult) {
      const userContent = hasCleanText
        ? [{ type: "text", text: `Please parse the following CV into the JSON schema:\n\n${text}` } as any]
        : buildFilePart(data.file, "CV / Résumé");

      rawResult = await callGateway([
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ]);
    }

    try {
      const cleaned = rawResult.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
      return JSON.parse(cleaned) as ParsedEuropassCv;
    } catch (e) {
      console.error("Failed to parse AI output as JSON:", rawResult);
      throw new Error("AI returned malformed data.");
    }
  });
