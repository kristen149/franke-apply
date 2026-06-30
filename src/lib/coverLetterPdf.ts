import { jsPDF } from "jspdf";

export type CoverLetterPdfOpts = {
  letter: string;
  applicantName?: string;
  applicantEmail?: string;
  applicantPhone?: string;
  applicantAddress?: string;
  company?: string;
  role?: string;
  lang?: "EN" | "DE";
};

/**
 * Generate a professional, DIN-5008-inspired cover letter PDF on A4.
 * - Helvetica (built-in, Unicode-safe for Latin-1 incl. German umlauts)
 * - Sender block top-right
 * - Recipient block left, place + date right-aligned
 * - Subject line bold, body justified-feel via wrapping
 */
export function downloadCoverLetterPdf(opts: CoverLetterPdfOpts) {
  const {
    letter,
    applicantName = "",
    applicantEmail = "",
    applicantPhone = "",
    applicantAddress = "",
    company = "",
    role = "",
    lang = "EN",
  } = opts;

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = 210;
  const pageH = 297;
  const marginL = 25;
  const marginR = 20;
  const marginT = 25;
  const marginB = 25;
  const contentW = pageW - marginL - marginR;

  // Header rule
  doc.setDrawColor(40, 40, 40);
  doc.setLineWidth(0.2);

  // Sender block (top-right, small)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  const senderLines = [
    applicantName,
    applicantAddress,
    applicantPhone,
    applicantEmail,
  ].filter(Boolean) as string[];
  let y = marginT;
  senderLines.forEach((line, i) => {
    doc.text(line, pageW - marginR, marginT + i * 4.2, { align: "right" });
  });

  // (Applicant name title removed — sender block top-right already carries the name)

  y = marginT + Math.max(senderLines.length * 4.2, 14) + 14;

  // Recipient
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(20, 20, 20);
  if (company) {
    doc.text(company, marginL, y);
    y += 5;
    doc.setTextColor(110, 110, 110);
    doc.text(lang === "DE" ? "Personalabteilung" : "Hiring Team", marginL, y);
    doc.setTextColor(20, 20, 20);
    y += 10;
  } else {
    y += 6;
  }

  // Date right-aligned
  const today = new Date();
  const dateStr =
    lang === "DE"
      ? today.toLocaleDateString("de-DE", { day: "2-digit", month: "long", year: "numeric" })
      : today.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  doc.setFontSize(10.5);
  doc.setTextColor(80, 80, 80);
  doc.text(dateStr, pageW - marginR, y - 10, { align: "right" });

  // Parse incoming letter: strip a duplicated header/date/greeting block if the AI
  // already wrote them, by detecting common patterns. We keep it simple: render
  // the AI letter verbatim as the body, but skip leading lines that just repeat
  // sender/recipient/date metadata (common when mode="din").
  const rawLines = letter.replace(/\r\n/g, "\n").split("\n");
  // Filter out lines that duplicate the template header/footer metadata,
  // wherever they appear (top of letter, between greeting/body, etc.).
  const skipExact = new Set(
    [applicantName, company, applicantEmail, applicantPhone, applicantAddress, dateStr]
      .map((s) => (s || "").trim().toLowerCase())
      .filter(Boolean),
  );
  // Match a German or English "Place, 22. Mai 2024" / "Munich, March 15, 2026" line.
  const placeDateRe =
    /^[A-Za-zÄÖÜäöüß.\- ]{2,40},\s*(\d{1,2}\.\s*[A-Za-zÄÖÜäöüß]+\s*\d{4}|[A-Za-zÄÖÜäöüß]+\s+\d{1,2},?\s*\d{4})\.?$/;
  // Match a bare date line.
  const bareDateRe =
    /^(\d{1,2}\.\s*[A-Za-zÄÖÜäöüß]+\s*\d{4}|[A-Za-zÄÖÜäöüß]+\s+\d{1,2},?\s*\d{4})\.?$/;
  const personalRoleRe = /^(personalabteilung|hr department|hiring team|recruiting team|recruitment team)$/i;
  const subjectRe = /^(betreff|subject)\s*:/i;

  const filtered = rawLines.filter((raw) => {
    const ln = raw.trim();
    if (!ln) return true; // keep blank lines for paragraph spacing
    const low = ln.toLowerCase();
    if (skipExact.has(low)) return false;
    if (placeDateRe.test(ln)) return false;
    if (bareDateRe.test(ln)) return false;
    if (personalRoleRe.test(ln)) return false;
    // Strip subject line — we render it ourselves
    if (subjectRe.test(ln) && role) return false;
    return true;
  });

  // Trim leading/trailing blank lines
  let start = 0;
  while (start < filtered.length && !filtered[start].trim()) start++;
  let end = filtered.length;
  while (end > start && !filtered[end - 1].trim()) end--;
  const body = filtered.slice(start, end).join("\n").trim();

  // Subject line
  if (role) {
    y += 4;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(20, 20, 20);
    const label = lang === "DE" ? "Betreff: " : "Subject: ";
    const subj = label + (lang === "DE" ? `Bewerbung als ${role}` : `Application for ${role}`);
    const subjLines = doc.splitTextToSize(subj, contentW);
    doc.text(subjLines, marginL, y);
    y += subjLines.length * 5 + 6;
  }

  // Body — fit to one page by auto-shrinking font size / line height / paragraph gap
  const bodyTop = y;
  const signatureReserve = 14; // mm reserved for blank line + signature name
  const bodyMaxH = pageH - marginB - bodyTop - signatureReserve;

  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\n+/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  // Candidate type scales, from comfortable → tight. Pick the largest that fits.
  const scales = [
    { fs: 12.5, lh: 6.0, pg: 4.5 },
    { fs: 12.0, lh: 5.8, pg: 4.2 },
    { fs: 11.5, lh: 5.5, pg: 4.0 },
    { fs: 11.0, lh: 5.2, pg: 3.5 },
    { fs: 10.5, lh: 5.0, pg: 3.2 },
    { fs: 10.0, lh: 4.7, pg: 3.0 },
    { fs: 9.5, lh: 4.4, pg: 2.6 },
  ];

  const measure = (fs: number, lh: number, pg: number) => {
    doc.setFontSize(fs);
    let h = 0;
    paragraphs.forEach((p, i) => {
      const wrapped = doc.splitTextToSize(p, contentW) as string[];
      h += wrapped.length * lh;
      if (i < paragraphs.length - 1) h += pg;
    });
    return h;
  };

  doc.setFont("helvetica", "normal");
  let chosen = scales[scales.length - 1];
  for (const s of scales) {
    if (measure(s.fs, s.lh, s.pg) <= bodyMaxH) { chosen = s; break; }
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(chosen.fs);
  doc.setTextColor(30, 30, 30);

  // Manual justification — stretch inter-word spacing so each non-final line
  // exactly fills contentW. jsPDF's built-in align:"justify" is unreliable when
  // pre-wrapping, so we draw word-by-word with a computed gap.
  const drawJustifiedLine = (line: string, yPos: number) => {
    const words = line.trim().split(/\s+/);
    if (words.length === 1) {
      doc.text(words[0], marginL, yPos);
      return;
    }
    const wordsWidth = words.reduce((sum, w) => sum + doc.getTextWidth(w), 0);
    const gap = (contentW - wordsWidth) / (words.length - 1);
    let x = marginL;
    words.forEach((w, i) => {
      doc.text(w, x, yPos);
      x += doc.getTextWidth(w) + gap;
      void i;
    });
  };

  paragraphs.forEach((flat, idx) => {
    const wrapped = doc.splitTextToSize(flat, contentW) as string[];
    wrapped.forEach((line, i) => {
      const isLast = i === wrapped.length - 1;
      const wordCount = line.trim().split(/\s+/).length;
      // Don't justify the last line of a paragraph, single-word lines,
      // or lines that already nearly fill the width (avoid awkward gaps).
      const lineWidth = doc.getTextWidth(line);
      const tooShort = lineWidth < contentW * 0.55;
      if (isLast || wordCount < 2 || tooShort) {
        doc.text(line, marginL, y);
      } else {
        drawJustifiedLine(line, y);
      }
      y += chosen.lh;
    });
    if (idx < paragraphs.length - 1) y += chosen.pg;
  });

  // Signature
  if (applicantName && !body.toLowerCase().includes(applicantName.toLowerCase().split(" ")[0])) {
    y += 6;
    doc.setFontSize(chosen.fs);
    doc.setTextColor(20, 20, 20);
    doc.text(applicantName, marginL, y);
  }

  // Footer page number (will normally just be "1 / 1")
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `${i} / ${pageCount}`,
      pageW - marginR,
      pageH - 10,
      { align: "right" },
    );
  }

  const safeCompany = (company || "company").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const safeRole = (role || "cover-letter").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  doc.save(`cover-letter_${safeCompany}_${safeRole}.pdf`);
}
