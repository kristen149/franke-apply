import { jsPDF } from "jspdf";
import { type CVStructure } from "./aiWorkstation.functions";

type TemplateType = "din-a4" | "modern" | "classic" | "minimalist" | "europass";
type AccentColorType = "indigo" | "emerald" | "blue" | "amber" | "slate" | "rose";

// Accent colors in RGB for jsPDF
const ACCENT_RGB: Record<AccentColorType, [number, number, number]> = {
  indigo: [79, 70, 229],
  emerald: [16, 185, 129],
  blue: [37, 99, 235],
  amber: [217, 119, 6],
  slate: [30, 41, 59],
  rose: [225, 29, 72]
};

export type CvPdfOpts = {
  cvData: CVStructure;
  templateStyle: TemplateType;
  accentColor: AccentColorType;
  photo: string | null;
  lang: "EN" | "DE";
};

export function downloadCvPdf(opts: CvPdfOpts) {
  const { cvData, templateStyle, accentColor, photo, lang } = opts;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = 210;
  const pageH = 297;
  const marginL = 20;
  const marginR = 20;
  const contentW = pageW - marginL - marginR;
  
  const accent = ACCENT_RGB[accentColor];
  
  let y = 20;

  // Helper: check page bounds and auto-page
  const checkPage = (heightNeeded: number) => {
    if (y + heightNeeded > pageH - 20) {
      doc.addPage();
      y = 20;
      return true;
    }
    return false;
  };

  // Helper: draw fully justified text
  const drawJustifiedText = (text: string, xPos: number, width: number, lineSpacing: number) => {
    const paragraphs = text.split("\n");
    paragraphs.forEach((pText) => {
      const wrapped = doc.splitTextToSize(pText, width) as string[];
      wrapped.forEach((line, i) => {
        const isLast = i === wrapped.length - 1;
        const words = line.trim().split(/\s+/);
        if (isLast || words.length <= 1) {
          doc.text(line, xPos, y);
        } else {
          const wordsWidth = words.reduce((sum, w) => sum + doc.getTextWidth(w), 0);
          const gap = (width - wordsWidth) / (words.length - 1);
          let currX = xPos;
          words.forEach((w) => {
            doc.text(w, currX, y);
            currX += doc.getTextWidth(w) + gap;
          });
        }
        y += lineSpacing;
      });
      y += 1.5; // paragraph gap
    });
  };

  // Helper: draw section header
  const drawSectionHeader = (title: string) => {
    checkPage(12);
    y += 4;
    
    // Left Accent bar
    doc.setFillColor(accent[0], accent[1], accent[2]);
    doc.rect(marginL, y, 3, 5, "F");
    
    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text(title.toUpperCase(), marginL + 5, y + 4.2);
    
    // Underline
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.2);
    doc.line(marginL, y + 6.5, pageW - marginR, y + 6.5);
    
    y += 11;
  };

  // Render 1: Standard DIN-A4 Timeline style
  const renderDinA4 = () => {
    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(accent[0], accent[1], accent[2]);
    doc.text(cvData.personalInfo.fullName, marginL, y + 5);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    
    const contactLine2Parts = [
      cvData.personalInfo.phone,
      cvData.personalInfo.email
    ].filter(Boolean);

    const contactLines = [
      cvData.personalInfo.address,
      contactLine2Parts.join("  ·  "),
      cvData.personalInfo.website
    ].filter(Boolean) as string[];

    contactLines.forEach((line, i) => {
      doc.text(line, marginL, y + 11 + i * 5); // Increased spacing to 5mm
    });

    // Bewerbungsfoto
    if (photo) {
      try {
        doc.addImage(photo, "JPEG", pageW - marginR - 30, y, 30, 38);
      } catch (e) {
        console.error("Failed to add photo to PDF:", e);
      }
    }
    
    y += Math.max(contactLines.length * 5 + 13, 42);

    // Summary
    if (cvData.professionalSummary) {
      drawSectionHeader(lang === "DE" ? "Kurzprofil" : "Professional Summary");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(60, 60, 60);
      const summaryLines = doc.splitTextToSize(cvData.professionalSummary, contentW);
      checkPage(summaryLines.length * 4.5 + 4);
      drawJustifiedText(cvData.professionalSummary, marginL, contentW, 4.5);
      y += 3;
    }

    // Work Experience
    if (cvData.workExperience.length > 0) {
      drawSectionHeader(lang === "DE" ? "Berufserfahrung" : "Work Experience");
      cvData.workExperience.forEach((exp) => {
        // Estimate height (bullet line height is 4.8mm, extra gap per bullet is 3.5mm)
        let blockHeight = 10;
        exp.highlights.forEach((h) => {
          const lines = doc.splitTextToSize(h, contentW - 55 - 4);
          blockHeight += lines.length * 4.8 + 3.5;
        });

        checkPage(blockHeight);
        
        // Dates & Location on the Left column (width 45mm)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(110, 110, 110);
        doc.text(`${exp.startDate} - ${exp.endDate}`, marginL, y + 3);
        
        if (exp.location) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8.5);
          doc.text(exp.location, marginL, y + 7.5);
        }

        // Title and Company on the Right column (split to wrap)
        const posLines = doc.splitTextToSize(exp.position, contentW - 50);
        const compLines = doc.splitTextToSize(exp.company, contentW - 50);
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(30, 30, 30);
        doc.text(posLines, marginL + 50, y + 3);
        
        y += (posLines.length - 1) * 4.2;
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(accent[0], accent[1], accent[2]);
        doc.text(compLines, marginL + 50, y + 7);
        
        y += (compLines.length - 1) * 4 + 10;

        // Bullets (hanging indent & justified)
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(60, 60, 60);
        exp.highlights.forEach((h) => {
          doc.text("•", marginL + 50, y);
          drawJustifiedText(h, marginL + 54, contentW - 55 - 4, 4.8); // 4.8 line spacing for bullet justification
          y += 2.0; // extra spacing between bullets
        });
        
        y += 1.5;
      });
    }

    // Education
    if (cvData.education.length > 0) {
      drawSectionHeader(lang === "DE" ? "Ausbildung" : "Education");
      cvData.education.forEach((edu) => {
        checkPage(12);
        
        // Dates Left
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(110, 110, 110);
        doc.text(`${edu.startDate} - ${edu.endDate}`, marginL, y + 3);

        // Degree and Institution Right (split to wrap)
        const degLines = doc.splitTextToSize(edu.degree, contentW - 50);
        const instLines = doc.splitTextToSize(edu.institution, contentW - 50);
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(30, 30, 30);
        doc.text(degLines, marginL + 50, y + 3);
        
        y += (degLines.length - 1) * 4.2;
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(60, 60, 60);
        doc.text(instLines, marginL + 50, y + 7.2);
        
        y += (instLines.length - 1) * 3.8;
        
        if (edu.grade) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(8.5);
          doc.setTextColor(100, 100, 100);
          doc.text(`${lang === "DE" ? "Note" : "Grade"}: ${edu.grade}`, marginL + 50, y + 11);
          y += 14;
        } else {
          y += 11;
        }
      });
    }

    // Skills
    if (cvData.skills.length > 0) {
      drawSectionHeader(lang === "DE" ? "Kenntnisse" : "Skills");
      cvData.skills.forEach((s) => {
        const catLines = doc.splitTextToSize(s.category + ":", 45);
        const itemLines = doc.splitTextToSize(s.items.join(", "), contentW - 50);
        const h = Math.max(catLines.length, itemLines.length) * 4.5;
        
        checkPage(h + 2);
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(60, 60, 60);
        doc.text(catLines, marginL, y + 3);
        
        doc.setFont("helvetica", "normal");
        doc.text(itemLines, marginL + 50, y + 3);
        
        y += h + 2;
      });
    }

    // Languages
    if (cvData.languages.length > 0) {
      drawSectionHeader(lang === "DE" ? "Sprachen" : "Languages");
      cvData.languages.forEach((l) => {
        const profLines = doc.splitTextToSize(l.proficiency, contentW - 50);
        const h = Math.max(1, profLines.length) * 4.5;
        checkPage(h + 2);
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(60, 60, 60);
        doc.text(l.language + ":", marginL, y + 3);
        
        doc.setFont("helvetica", "normal");
        doc.text(profLines, marginL + 50, y + 3);
        
        y += h + 2;
      });
    }
  };

  // Render 2: Modern Two Column Style
  const renderModern = () => {
    // We render a colored left sidebar and main right column
    // Sidebar width: 60mm
    const sidebarW = 60;
    const rightColL = marginL + sidebarW + 5; // 20 + 60 + 5 = 85
    const rightColW = pageW - rightColL - marginR; // 210 - 85 - 20 = 105

    // Dynamic sidebar helper to match preview (#313133)
    const drawSidebarBg = () => {
      doc.setFillColor(49, 49, 51);
      doc.rect(0, 0, marginL + sidebarW, pageH, "F");
      
      // Subtle white border matching preview
      doc.setDrawColor(255, 255, 255);
      doc.setLineWidth(0.3);
      doc.line(marginL + sidebarW, 0, marginL + sidebarW, pageH);
    };

    // Draw background block for left column on page 1
    drawSidebarBg();

    // Left Column content
    let sidebarY = 20;

    // Photo
    if (photo) {
      try {
        doc.addImage(photo, "JPEG", marginL + 3, sidebarY, 32, 40);
        sidebarY += 44;
      } catch (e) {
        console.error(e);
      }
    }

    // Contact
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(accent[0], accent[1], accent[2]);
    doc.text("CONTACT", marginL, sidebarY);
    
    // Draw underline in accent color
    doc.setDrawColor(accent[0], accent[1], accent[2]);
    doc.setLineWidth(0.3);
    doc.line(marginL, sidebarY + 2, marginL + sidebarW - 5, sidebarY + 2);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(226, 232, 240);
    sidebarY += 5.5;

    const contactFields = [
      cvData.personalInfo.address,
      cvData.personalInfo.phone,
      cvData.personalInfo.email,
      cvData.personalInfo.website
    ].filter(Boolean) as string[];

    contactFields.forEach((field) => {
      const wrapped = doc.splitTextToSize(field, sidebarW - 5);
      if (field === cvData.personalInfo.website) {
        doc.setTextColor(248, 250, 252);
        doc.setFont("helvetica", "bold");
      } else {
        doc.setTextColor(203, 213, 225);
        doc.setFont("helvetica", "normal");
      }
      doc.text(wrapped, marginL, sidebarY);
      sidebarY += wrapped.length * 3.4 + 1.0;
    });

    sidebarY += 3;

    // Skills Sidebar
    if (cvData.skills.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text("SKILLS", marginL, sidebarY);
      
      doc.setDrawColor(accent[0], accent[1], accent[2]);
      doc.line(marginL, sidebarY + 2, marginL + sidebarW - 5, sidebarY + 2);
      
      sidebarY += 5.5;
      cvData.skills.forEach((s) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(241, 245, 249);
        doc.text(s.category, marginL, sidebarY);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(203, 213, 225);
        const wrapped = doc.splitTextToSize(s.items.join(", "), sidebarW - 5);
        doc.text(wrapped, marginL, sidebarY + 3.0);
        sidebarY += wrapped.length * 3.0 + 3.5;
      });
    }

    // Languages Sidebar
    if (cvData.languages.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text("LANGUAGES", marginL, sidebarY);
      
      doc.setDrawColor(accent[0], accent[1], accent[2]);
      doc.line(marginL, sidebarY + 2, marginL + sidebarW - 5, sidebarY + 2);
      
      sidebarY += 5.5;
      cvData.languages.forEach((l) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(241, 245, 249);
        doc.text(l.language, marginL, sidebarY);
        
        doc.setFont("helvetica", "normal");
        doc.setTextColor(203, 213, 225);
        const wrapped = doc.splitTextToSize(l.proficiency, sidebarW - 5);
        doc.text(wrapped, marginL, sidebarY + 3.0);
        sidebarY += wrapped.length * 3.0 + 3.5;
      });
    }

    // Right Column Main Info
    y = 20;
    
    // Dynamic name scaling to prevent cutoff
    const fullNameUpper = cvData.personalInfo.fullName.toUpperCase();
    const nameLength = fullNameUpper.length;
    const nameFontSize = nameLength > 25 ? 16 : (nameLength > 20 ? 18 : 22);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(nameFontSize);
    doc.setTextColor(accent[0], accent[1], accent[2]);
    
    const nameLines = doc.splitTextToSize(fullNameUpper, rightColW);
    nameLines.forEach((line: string, idx: number) => {
      doc.text(line, rightColL, y + 6 + idx * (nameFontSize * 0.4));
    });
    
    const nameHeightOffset = 6 + (nameLines.length - 1) * (nameFontSize * 0.4);
    
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(lang === "DE" ? "LEBENSLAUF" : "RESUME", rightColL, y + nameHeightOffset + 4.5);
    
    y += nameHeightOffset + 12;

    // Summary
    if (cvData.professionalSummary) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 40);
      doc.text(lang === "DE" ? "KURZPROFIL" : "SUMMARY", rightColL, y);
      
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.line(rightColL, y + 2, pageW - marginR, y + 2);
      
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.0);
      doc.setTextColor(60, 60, 60);
      
      const wrapped = doc.splitTextToSize(cvData.professionalSummary, rightColW);
      if (y + wrapped.length * 3.5 > pageH - 20) {
        doc.addPage();
        y = 20;
        drawSidebarBg();
      }
      drawJustifiedText(cvData.professionalSummary, rightColL, rightColW, 3.5);
      y += 6;
    }

    // Experience Right Column
    if (cvData.workExperience.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 40);
      doc.text(lang === "DE" ? "BERUFSERFAHRUNG" : "EXPERIENCE", rightColL, y);
      
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.line(rightColL, y + 2, pageW - marginR, y + 2);
      
      y += 6.5;
      cvData.workExperience.forEach((exp) => {
        let blockHeight = 8;
        const bulletLines: string[][] = [];
        exp.highlights.forEach((h) => {
          const lines = doc.splitTextToSize(h, rightColW - 6);
          bulletLines.push(lines);
          blockHeight += lines.length * 3.4;
        });

        // custom page check since we have sidebar
        if (y + blockHeight > pageH - 20) {
          doc.addPage();
          y = 20;
          drawSidebarBg();
        }

        // Title and Dates
        const posLines = doc.splitTextToSize(exp.position, rightColW - 40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 30, 30);
        doc.text(posLines, rightColL, y + 2);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(110, 110, 110);
        doc.text(`${exp.startDate} - ${exp.endDate}`, pageW - marginR, y + 2, { align: "right" });
        
        y += (posLines.length - 1) * 3.4;

        // Company and Location
        const compLines = doc.splitTextToSize(exp.company, rightColW - 40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.0);
        doc.setTextColor(accent[0], accent[1], accent[2]);
        doc.text(compLines, rightColL, y + 5.5);
        
        if (exp.location) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(7.5);
          doc.setTextColor(110, 110, 110);
          doc.text(exp.location, pageW - marginR, y + 5.5, { align: "right" });
        }

        y += (compLines.length - 1) * 3.4 + 8.5;

        // Bullets (hanging indent)
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.0);
        doc.setTextColor(70, 70, 70);
        bulletLines.forEach((lines) => {
          doc.text("•", rightColL, y);
          doc.text(lines, rightColL + 4, y);
          y += lines.length * 3.4;
        });
        
        y += 2.5;
      });
    }

    // Education Right Column
    if (cvData.education.length > 0) {
      y += 1.5;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 40);
      doc.text(lang === "DE" ? "AUSBILDUNG" : "EDUCATION", rightColL, y);
      
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.line(rightColL, y + 2, pageW - marginR, y + 2);
      
      y += 6.5;
      cvData.education.forEach((edu) => {
        if (y + 11 > pageH - 20) {
          doc.addPage();
          y = 20;
          drawSidebarBg();
        }

        // Degree and Dates
        const degLines = doc.splitTextToSize(edu.degree, rightColW - 40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(30, 30, 30);
        doc.text(degLines, rightColL, y + 2);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(110, 110, 110);
        doc.text(`${edu.startDate} - ${edu.endDate}`, pageW - marginR, y + 2, { align: "right" });
        
        y += (degLines.length - 1) * 3.4;

        // Institution
        const instLines = doc.splitTextToSize(edu.institution, rightColW);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.0);
        doc.setTextColor(60, 60, 60);
        doc.text(instLines, rightColL, y + 5.5);
        
        y += (instLines.length - 1) * 3.2;
        
        if (edu.grade) {
          doc.setFont("helvetica", "italic");
          doc.setFontSize(7.5);
          doc.setTextColor(110, 110, 110);
          doc.text(`Grade: ${edu.grade}`, rightColL, y + 9);
          y += 11;
        } else {
          y += 8.5;
        }
      });
    }
  };

  // Render 3: Classic Serif
  const renderClassic = () => {
    // Serif Header Centered
    doc.setFont("times", "normal");
    doc.setFontSize(24);
    doc.setTextColor(30, 30, 30);
    doc.text(cvData.personalInfo.fullName, pageW / 2, y + 5, { align: "center" });
    
    doc.setFontSize(9.5);
    doc.setTextColor(90, 90, 90);
    
    const fields = [
      cvData.personalInfo.address,
      cvData.personalInfo.phone,
      cvData.personalInfo.email,
      cvData.personalInfo.website
    ].filter(Boolean) as string[];

    doc.text(fields.join("  •  "), pageW / 2, y + 11.5, { align: "center" });

    if (photo) {
      try {
        doc.addImage(photo, "JPEG", pageW - marginR - 25, y, 25, 32);
      } catch (e) {}
    }
    
    y += 20;

    const drawClassicHeader = (title: string) => {
      checkPage(12);
      y += 3;
      doc.setFont("times", "bold");
      doc.setFontSize(11);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(title.toUpperCase(), pageW / 2, y, { align: "center" });
      
      doc.setDrawColor(180, 180, 180);
      doc.setLineWidth(0.3);
      doc.line(marginL, y + 2, pageW - marginR, y + 2);
      y += 7.5;
    };

    // Summary
    if (cvData.professionalSummary) {
      drawClassicHeader(lang === "DE" ? "Kurzprofil" : "Professional Summary");
      doc.setFont("times", "normal");
      doc.setFontSize(10);
      doc.setTextColor(60, 60, 60);
      const wrapped = doc.splitTextToSize(cvData.professionalSummary, contentW);
      checkPage(wrapped.length * 4.5 + 4);
      drawJustifiedText(cvData.professionalSummary, marginL, contentW, 4.5);
      y += 3;
    }

    // Experience
    if (cvData.workExperience.length > 0) {
      drawClassicHeader(lang === "DE" ? "Werdegang" : "Professional Experience");
      cvData.workExperience.forEach((exp) => {
        let blockHeight = 10;
        const bulletLines: string[][] = [];
        exp.highlights.forEach((h) => {
          const lines = doc.splitTextToSize(h, contentW - 8);
          bulletLines.push(lines);
          blockHeight += lines.length * 4.2;
        });

        checkPage(blockHeight);

        // Position and Company (comma separated, wrapped)
        const titleText = `${exp.position}, ${exp.company}`;
        const titleLines = doc.splitTextToSize(titleText, 125);

        doc.setFont("times", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(30, 30, 30);
        doc.text(titleLines, marginL, y + 2);

        doc.setFont("times", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(100, 100, 100);
        doc.text(`${exp.startDate} – ${exp.endDate}`, pageW - marginR, y + 2, { align: "right" });

        y += (titleLines.length - 1) * 4.2;

        if (exp.location) {
          y += 6;
          doc.setFont("times", "italic");
          doc.text(exp.location, marginL, y);
          y += 4.5;
        } else {
          y += 7;
        }

        // Bullets (hanging indent)
        doc.setFont("times", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(60, 60, 60);
        bulletLines.forEach((lines) => {
          doc.text("•", marginL + 2, y);
          doc.text(lines, marginL + 6, y);
          y += lines.length * 4.2;
        });

        y += 2.5;
      });
    }

    // Education
    if (cvData.education.length > 0) {
      drawClassicHeader(lang === "DE" ? "Ausbildung" : "Education");
      cvData.education.forEach((edu) => {
        checkPage(12);
        
        const degLines = doc.splitTextToSize(edu.degree, 125);
        doc.setFont("times", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(30, 30, 30);
        doc.text(degLines, marginL, y + 2);
        
        doc.setFont("times", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(100, 100, 100);
        doc.text(`${edu.startDate} – ${edu.endDate}`, pageW - marginR, y + 2, { align: "right" });
        
        y += (degLines.length - 1) * 4.2;

        const instLines = doc.splitTextToSize(edu.institution, contentW);
        doc.setTextColor(60, 60, 60);
        doc.text(instLines, marginL, y + 6);
        
        y += (instLines.length - 1) * 3.8;
        
        if (edu.grade) {
          doc.setFont("times", "italic");
          doc.text(`Grade: ${edu.grade}`, marginL, y + 9.8);
          y += 13.5;
        } else {
          y += 10;
        }
      });
    }

    // Skills & Languages (Combined)
    if (cvData.skills.length > 0 || cvData.languages.length > 0) {
      drawClassicHeader("Skills & Languages");
      
      doc.setFont("times", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(60, 60, 60);
      
      cvData.skills.forEach((s) => {
        const catLines = doc.splitTextToSize(s.category + ":", 30);
        const itemLines = doc.splitTextToSize(s.items.join(", "), contentW - 35);
        const h = Math.max(catLines.length, itemLines.length) * 4.5;
        
        checkPage(h + 2);
        
        doc.setFont("times", "bold");
        doc.text(catLines, marginL, y + 3);
        
        doc.setFont("times", "normal");
        doc.text(itemLines, marginL + 35, y + 3);
        
        y += h + 2;
      });

      if (cvData.languages.length > 0) {
        const langLabel = "Languages:";
        const langStr = cvData.languages.map(l => `${l.language} (${l.proficiency})`).join(", ");
        const langLines = doc.splitTextToSize(langStr, contentW - 35);
        const h = langLines.length * 4.5;
        
        checkPage(h + 2);
        
        doc.setFont("times", "bold");
        doc.text(langLabel, marginL, y + 3);
        
        doc.setFont("times", "normal");
        doc.text(langLines, marginL + 35, y + 3);
        
        y += h + 2;
      }
    }
  };

  // Render 4: Minimalist
  const renderMinimal = () => {
    // Left Name, Right Contacts
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(30, 30, 30);
    doc.text(cvData.personalInfo.fullName, marginL, y + 4);
    
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(110, 110, 110);
    const details = [
      cvData.personalInfo.email,
      cvData.personalInfo.phone,
      cvData.personalInfo.address
    ].filter(Boolean).join("  |  ");
    doc.text(details, pageW - marginR, y + 3, { align: "right" });
    
    if (cvData.personalInfo.website) {
      doc.text(cvData.personalInfo.website, pageW - marginR, y + 7, { align: "right" });
    }

    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.2);
    doc.line(marginL, y + 10, pageW - marginR, y + 10);
    
    y += 15;

    const drawMinimalHeader = (title: string) => {
      checkPage(9);
      y += 1;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(accent[0], accent[1], accent[2]);
      doc.text(title.toUpperCase(), marginL, y);
      doc.line(marginL, y + 1.5, pageW - marginR, y + 1.5);
      y += 5.5;
    };

    // Summary
    if (cvData.professionalSummary) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(100, 100, 100);
      const wrapped = doc.splitTextToSize(cvData.professionalSummary, contentW);
      checkPage(wrapped.length * 4 + 3);
      drawJustifiedText(cvData.professionalSummary, marginL, contentW, 4);
      y += 3;
    }

    // Experience
    if (cvData.workExperience.length > 0) {
      drawMinimalHeader(lang === "DE" ? "Berufserfahrung" : "Experience");
      cvData.workExperience.forEach((exp) => {
        let blockHeight = 7;
        const bulletLines: string[][] = [];
        exp.highlights.forEach((h) => {
          const lines = doc.splitTextToSize(h, contentW - 8);
          bulletLines.push(lines);
          blockHeight += lines.length * 3.8;
        });

        checkPage(blockHeight);

        // Position and Company (comma separated, wrapped)
        const titleText = `${exp.position}, ${exp.company}`;
        const titleLines = doc.splitTextToSize(titleText, 125);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(30, 30, 30);
        doc.text(titleLines, marginL, y + 2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);
        doc.text(`${exp.startDate} - ${exp.endDate}`, pageW - marginR, y + 2, { align: "right" });

        y += (titleLines.length - 1) * 3.8 + 5.5;

        // Bullets (hanging indent)
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(60, 60, 60);
        bulletLines.forEach((lines) => {
          doc.text("•", marginL + 2, y);
          doc.text(lines, marginL + 6, y);
          y += lines.length * 3.8;
        });

        y += 2;
      });
    }

    // Education
    if (cvData.education.length > 0) {
      drawMinimalHeader(lang === "DE" ? "Ausbildung" : "Education");
      cvData.education.forEach((edu) => {
        checkPage(6.5);
        
        const eduText = `${edu.degree}, ${edu.institution}`;
        const eduLines = doc.splitTextToSize(eduText, 125);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(30, 30, 30);
        doc.text(eduLines, marginL, y + 2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);
        doc.text(`${edu.startDate} - ${edu.endDate}`, pageW - marginR, y + 2, { align: "right" });
        
        y += (eduLines.length - 1) * 3.8 + 5.5;
      });
    }

    // Skills
    if (cvData.skills.length > 0) {
      drawMinimalHeader(lang === "DE" ? "Fähigkeiten" : "Skills");
      cvData.skills.forEach((s) => {
        const catLines = doc.splitTextToSize(s.category + ":", 25);
        const itemLines = doc.splitTextToSize(s.items.join(", "), contentW - 30);
        const h = Math.max(catLines.length, itemLines.length) * 4;
        
        checkPage(h + 2);
        
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(50, 50, 50);
        doc.text(catLines, marginL, y + 2);
        
        doc.setFont("helvetica", "normal");
        doc.text(itemLines, marginL + 30, y + 2);
        
        y += h + 2;
      });
    }

    // Languages
    if (cvData.languages.length > 0) {
      drawMinimalHeader(lang === "DE" ? "Sprachen" : "Languages");
      const langStr = cvData.languages.map(l => `${l.language} (${l.proficiency})`).join("   ·   ");
      const langLines = doc.splitTextToSize(langStr, contentW);
      const h = langLines.length * 4;
      
      checkPage(h + 2);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(60, 60, 60);
      doc.text(langLines, marginL, y + 2);
      
      y += h + 2;
    }
  };

  // Render 5: Europass
  const renderEuropass = () => {
    const epBlue = [14, 65, 148]; // Europass Blue #0E4194
    const leftColW = 55;
    const rightColL = marginL + leftColW;
    const rightColW = pageW - marginL - marginR - leftColW;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(epBlue[0], epBlue[1], epBlue[2]);
    doc.text("Curriculum Vitae", rightColL, y);
    y += 12;

    // Contact Info (Personal Information)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(epBlue[0], epBlue[1], epBlue[2]);
    doc.text(lang === "DE" ? "PERSÖNLICHE ANGABEN" : "PERSONAL INFORMATION", rightColL, y);
    
    doc.setDrawColor(epBlue[0], epBlue[1], epBlue[2]);
    doc.setLineWidth(0.3);
    doc.line(marginL, y + 2, pageW - marginR, y + 2);
    y += 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(40, 40, 40);
    doc.text(cvData.personalInfo.fullName, rightColL, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);

    if (cvData.personalInfo.address) {
      doc.text(cvData.personalInfo.address, rightColL, y);
      y += 5;
    }
    const contactLine = [cvData.personalInfo.phone, cvData.personalInfo.email].filter(Boolean).join(" | ");
    if (contactLine) {
      doc.text(contactLine, rightColL, y);
      y += 5;
    }
    if (cvData.personalInfo.website) {
      doc.text(cvData.personalInfo.website, rightColL, y);
      y += 5;
    }

    if (photo) {
      try {
        doc.addImage(photo, "JPEG", marginL, 20, 30, 38);
      } catch (e) {}
    }
    y += 8;

    const drawEpSection = (title: string) => {
      checkPage(15);
      y += 5;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(epBlue[0], epBlue[1], epBlue[2]);
      doc.text(title, marginL, y); // Title on left col
      doc.setDrawColor(epBlue[0], epBlue[1], epBlue[2]);
      doc.setLineWidth(0.2);
      doc.line(marginL, y + 2, pageW - marginR, y + 2);
      y += 6;
    };

    if (cvData.professionalSummary) {
      drawEpSection(lang === "DE" ? "PROFIL" : "PROFILE");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(60, 60, 60);
      const wrapped = doc.splitTextToSize(cvData.professionalSummary, rightColW);
      checkPage(wrapped.length * 4.5 + 4);
      doc.text(wrapped, rightColL, y);
      y += wrapped.length * 4.5 + 4;
    }

    if (cvData.workExperience.length > 0) {
      drawEpSection(lang === "DE" ? "BERUFSERFAHRUNG" : "WORK EXPERIENCE");
      cvData.workExperience.forEach((exp) => {
        let blockHeight = 10;
        const bulletLines: string[][] = [];
        exp.highlights.forEach((h) => {
          const lines = doc.splitTextToSize(h, rightColW - 5);
          bulletLines.push(lines);
          blockHeight += lines.length * 4.2;
        });
        checkPage(blockHeight);

        // Dates in Left Col
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(40, 40, 40);
        doc.text(`${exp.startDate} – ${exp.endDate}`, marginL, y);

        // Data in Right Col
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(exp.position, rightColL, y);
        y += 5;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(exp.company + (exp.location ? ` | ${exp.location}` : ""), rightColL, y);
        y += 6;

        doc.setTextColor(60, 60, 60);
        bulletLines.forEach((lines) => {
          doc.text("•", rightColL, y);
          doc.text(lines, rightColL + 4, y);
          y += lines.length * 4.2;
        });
        y += 4;
      });
    }

    if (cvData.education.length > 0) {
      drawEpSection(lang === "DE" ? "SCHUL- UND BERUFSBILDUNG" : "EDUCATION AND TRAINING");
      cvData.education.forEach((edu) => {
        checkPage(12);
        
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(40, 40, 40);
        doc.text(`${edu.startDate} – ${edu.endDate}`, marginL, y);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.text(edu.degree, rightColL, y);
        y += 5;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(edu.institution, rightColL, y);
        y += 5;

        if (edu.grade) {
          doc.setFont("helvetica", "italic");
          doc.text(`Grade: ${edu.grade}`, rightColL, y);
          y += 5;
        }
        y += 4;
      });
    }

    if (cvData.skills.length > 0 || cvData.languages.length > 0) {
      drawEpSection(lang === "DE" ? "PERSÖNLICHE FÄHIGKEITEN" : "PERSONAL SKILLS");
      
      if (cvData.languages.length > 0) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(40, 40, 40);
        doc.text(lang === "DE" ? "Sprachen" : "Languages", marginL, y);

        const langStr = cvData.languages.map(l => `${l.language} (${l.proficiency})`).join(", ");
        const langLines = doc.splitTextToSize(langStr, rightColW);
        doc.text(langLines, rightColL, y);
        y += langLines.length * 5 + 4;
      }

      cvData.skills.forEach((s) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.setTextColor(40, 40, 40);
        
        const catLines = doc.splitTextToSize(s.category, leftColW - 5);
        doc.text(catLines, marginL, y);

        const itemLines = doc.splitTextToSize(s.items.join(", "), rightColW);
        doc.text(itemLines, rightColL, y);

        y += Math.max(catLines.length, itemLines.length) * 5 + 2;
      });
    }
  };

  // Run layout switcher
  switch (templateStyle) {
    case "din-a4":
      renderDinA4();
      break;
    case "modern":
      renderModern();
      break;
    case "classic":
      renderClassic();
      break;
    case "minimalist":
      renderMinimal();
      break;
    case "europass":
      renderEuropass();
      break;
  }

  // Draw Page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `${cvData.personalInfo.fullName}  ·  ${lang === "DE" ? "Lebenslauf" : "Resume"}`,
      marginL,
      pageH - 8
    );
    doc.text(
      `${i} / ${pageCount}`,
      pageW - marginR,
      pageH - 8,
      { align: "right" }
    );
  }

  const safeName = cvData.personalInfo.fullName.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  doc.save(`cv_${safeName}.pdf`);
}
