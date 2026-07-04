import { useState, useRef, useEffect } from "react";
import {
  Upload,
  FileText,
  Loader2,
  Sparkles,
  Download,
  Lock,
  Languages,
  Plus,
  Trash2,
  Globe,
  Palette,
  Layout,
  User,
  PlusCircle,
  Trash,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { translateCv, type UploadedFile, type CVStructure } from "@/lib/aiWorkstation.functions";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/auth";
import { PaywallModal } from "@/components/PaywallModal";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

type TemplateType = "din-a4" | "modern" | "classic" | "minimalist" | "europass";
type AccentColorType = "indigo" | "emerald" | "blue" | "amber" | "slate" | "rose";

const ACCENT_COLORS: Record<
  AccentColorType,
  {
    primary: string;
    text: string;
    bg: string;
    border: string;
    dark: string;
    light: string;
    hover: string;
  }
> = {
  indigo: {
    primary: "bg-indigo-600",
    text: "text-indigo-600",
    bg: "bg-indigo-50/50",
    border: "border-indigo-600",
    dark: "text-indigo-900",
    light: "border-indigo-100",
    hover: "hover:bg-indigo-100",
  },
  emerald: {
    primary: "bg-emerald-600",
    text: "text-emerald-600",
    bg: "bg-emerald-50/50",
    border: "border-emerald-600",
    dark: "text-emerald-900",
    light: "border-emerald-100",
    hover: "hover:bg-emerald-100",
  },
  blue: {
    primary: "bg-blue-600",
    text: "text-blue-600",
    bg: "bg-blue-50/50",
    border: "border-blue-600",
    dark: "text-blue-900",
    light: "border-blue-100",
    hover: "hover:bg-blue-100",
  },
  amber: {
    primary: "bg-amber-600",
    text: "text-amber-600",
    bg: "bg-amber-50/50",
    border: "border-amber-600",
    dark: "text-amber-900",
    light: "border-amber-100",
    hover: "hover:bg-amber-100",
  },
  slate: {
    primary: "bg-slate-800",
    text: "text-slate-800",
    bg: "bg-slate-100",
    border: "border-slate-800",
    dark: "text-slate-900",
    light: "border-slate-200",
    hover: "hover:bg-slate-200",
  },
  rose: {
    primary: "bg-rose-600",
    text: "text-rose-600",
    bg: "bg-rose-50/50",
    border: "border-rose-600",
    dark: "text-rose-900",
    light: "border-rose-100",
    hover: "hover:bg-rose-100",
  },
};

const ACCENT_RGB: Record<AccentColorType, [number, number, number]> = {
  indigo: [79, 70, 229],
  emerald: [16, 185, 129],
  blue: [37, 99, 235],
  amber: [217, 119, 6],
  slate: [30, 41, 59],
  rose: [225, 29, 72],
};

const ACCEPT = ".pdf,.txt,.md";
const MAX_BYTES = 6 * 1024 * 1024;

async function fileToUpload(f: File): Promise<UploadedFile> {
  if (f.size > MAX_BYTES) throw new Error("File is larger than 6 MB.");
  const buf = await f.arrayBuffer();
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return { name: f.name, mimeType: f.type || "application/octet-stream", data: btoa(bin) };
}

export function CVTranslatorWorkspace() {
  const { t } = useI18n();
  const { user } = useAuth();
  const isFree = user?.plan === "free";
  
  const refBonus = user
    ? parseInt(localStorage.getItem(`fa.ref_credits.${user.id}`) ?? "0", 10)
    : 0;
  const commBonus = user ? (localStorage.getItem(`fa.has_comm.${user.id}`) === "true" ? 1 : 0) : 0;
  const totalTrialDays = 7 + refBonus * 3 + commBonus;
  const trialDaysRemaining = user?.createdAt
    ? Math.max(
        0,
        totalTrialDays -
          (new Date().getTime() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24),
      )
    : 0;
  const isTrialActive = isFree && trialDaysRemaining > 0;
  const isLocked = isFree && !isTrialActive;

  const [paywall, setPaywall] = useState(false);

  const [cvFile, setCvFile] = useState<UploadedFile | null>(null);
  const [targetLang, setTargetLang] = useState<"EN" | "DE">("DE");
  const [templateStyle, setTemplateStyle] = useState<TemplateType>("europass");
  const [accentColor, setAccentColor] = useState<AccentColorType>("indigo");
  const [cvPhoto, setCvPhoto] = useState<string | null>(null);
  const [translatingCv, setTranslatingCv] = useState(false);
  const [cvData, setCvData] = useState<CVStructure | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [zoom, setZoom] = useState(1);

  const runTranslateCv = useServerFn(translateCv);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (f: File | undefined) => {
    if (!f) return;
    setUploadBusy(true);
    try {
      const uploaded = await fileToUpload(f);
      setCvFile(uploaded);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "File load failed");
    } finally {
      setUploadBusy(false);
    }
  };

  const handleTranslate = async () => {
    if (!cvFile) {
      toast.error(t("ws.needResume"));
      return;
    }
    setTranslatingCv(true);
    try {
      const result = await runTranslateCv({
        data: {
          file: cvFile,
          targetLang,
        },
      });
      setCvData(result);
      toast.success(t("ws.atsDone")); // Reuse translation completion toast or custom msg
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Translation failed");
    } finally {
      setTranslatingCv(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setCvPhoto(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleExport = async () => {
    if (!cvData) return;
    if (isLocked) {
      setPaywall(true);
      return;
    }
    try {
      const element = document.getElementById("cv-preview-a4");
      if (!element) throw new Error("Preview element not found");

      // Temporarily remove transform scaling
      const parent = element.parentElement;
      const oldTransform = parent?.style.transform;
      if (parent && oldTransform) parent.style.transform = "none";

      // Wait for DOM to update
      await new Promise((r) => setTimeout(r, 50));

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      // Restore zoom transform
      if (parent && oldTransform) parent.style.transform = oldTransform;

      const imgData = canvas.toDataURL("image/jpeg", 1.0);
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = 210;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${cvData.personalInfo.fullName.replace(/\s+/g, "_")}_CV.pdf`);

      toast.success(t("ws.downloaded"));
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Failed to download PDF");
    }
  };

  // Form input mutators
  const updatePersonalInfo = (field: string, val: string) => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      personalInfo: {
        ...cvData.personalInfo,
        [field]: val,
      },
    });
  };

  const updateSummary = (val: string) => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      professionalSummary: val,
    });
  };

  const updateExperience = (index: number, field: string, val: any) => {
    if (!cvData) return;
    const updated = [...cvData.workExperience];
    updated[index] = {
      ...updated[index],
      [field]: val,
    };
    setCvData({ ...cvData, workExperience: updated });
  };

  const addExperience = () => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      workExperience: [
        ...cvData.workExperience,
        { company: "", position: "", location: "", startDate: "", endDate: "", highlights: [""] },
      ],
    });
  };

  const removeExperience = (index: number) => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      workExperience: cvData.workExperience.filter((_, i) => i !== index),
    });
  };

  const updateEducation = (index: number, field: string, val: any) => {
    if (!cvData) return;
    const updated = [...cvData.education];
    updated[index] = {
      ...updated[index],
      [field]: val,
    };
    setCvData({ ...cvData, education: updated });
  };

  const addEducation = () => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      education: [
        ...cvData.education,
        { institution: "", degree: "", location: "", startDate: "", endDate: "", grade: "" },
      ],
    });
  };

  const removeEducation = (index: number) => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      education: cvData.education.filter((_, i) => i !== index),
    });
  };

  const updateSkillCategory = (index: number, val: string) => {
    if (!cvData) return;
    const updated = [...cvData.skills];
    updated[index] = {
      ...updated[index],
      category: val,
    };
    setCvData({ ...cvData, skills: updated });
  };

  const updateSkillItems = (index: number, itemsVal: string) => {
    if (!cvData) return;
    const updated = [...cvData.skills];
    updated[index] = {
      ...updated[index],
      items: itemsVal
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean),
    };
    setCvData({ ...cvData, skills: updated });
  };

  const addSkill = () => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      skills: [...cvData.skills, { category: "", items: [""] }],
    });
  };

  const removeSkill = (index: number) => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      skills: cvData.skills.filter((_, i) => i !== index),
    });
  };

  const updateLanguage = (index: number, field: string, val: string) => {
    if (!cvData) return;
    const updated = [...cvData.languages];
    updated[index] = {
      ...updated[index],
      [field]: val,
    };
    setCvData({ ...cvData, languages: updated });
  };

  const addLanguage = () => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      languages: [...cvData.languages, { language: "", proficiency: "" }],
    });
  };

  const removeLanguage = (index: number) => {
    if (!cvData) return;
    setCvData({
      ...cvData,
      languages: cvData.languages.filter((_, i) => i !== index),
    });
  };

  const themeColors = ACCENT_COLORS[accentColor];

  return (
    <div className="space-y-6">
      {/* Dynamic Styling injected strictly for PDF printing */}
      <style>{`
        @media print {
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          header, aside, main > div > div:first-child, .no-print, button, input, textarea, select {
            display: none !important;
          }
          .print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            z-index: 99999;
            background: white !important;
          }
        }
      `}</style>

      {/* Control Panel / Upload bar */}
      {cvData && (
        <div className="no-print rounded-2xl border bg-card p-5 shadow-soft">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
            {/* File input */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">
                {t("cv.uploadCv")}
              </Label>
              <div className="flex gap-2">
                <label className="flex flex-1 cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-surface px-3 py-1.5 text-xs text-foreground/80 hover:bg-secondary">
                  <span className="truncate max-w-[150px]">
                    {cvFile ? cvFile.name : t("ws.uploadResume")}
                  </span>
                  {uploadBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <input
                    type="file"
                    accept={ACCEPT}
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
                {cvFile && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive"
                    onClick={() => setCvFile(null)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Target translation language */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">
                {t("cv.targetLang")}
              </Label>
              <div className="flex gap-1 bg-muted p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTargetLang("DE")}
                  className={`flex-1 rounded-md py-1 text-xs font-semibold transition-all ${targetLang === "DE" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  German
                </button>
                <button
                  type="button"
                  onClick={() => setTargetLang("EN")}
                  className={`flex-1 rounded-md py-1 text-xs font-semibold transition-all ${targetLang === "EN" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Action buttons */}
            <Button
              onClick={handleTranslate}
              disabled={translatingCv || !cvFile}
              className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm transition-all"
            >
              {translatingCv ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {t("cv.translating")}
                </>
              ) : (
                <>
                  <Languages className="h-4 w-4" /> {t("cv.translateBtn")}
                </>
              )}
            </Button>

            <Button
              variant="outline"
              onClick={handleExport}
              disabled={!cvData}
              className="gap-1.5 border-primary/20 hover:bg-primary/5 hover:text-primary transition-all shadow-sm"
            >
              {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              {t("ws.download")}
            </Button>
          </div>

          {/* Layout & Accents select toolbar */}
          {cvData && (
            <div className="mt-4 pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 whitespace-nowrap">
                  <Layout className="h-3.5 w-3.5" /> {t("cv.selectTemplate")}
                </span>
                <div className="flex flex-nowrap overflow-x-auto gap-1 pb-1 scrollbar-hide w-full">
                  {(
                    ["europass", "din-a4", "modern", "classic", "minimalist"] as TemplateType[]
                  ).map((tmpl) => (
                    <button
                      key={tmpl}
                      onClick={() => setTemplateStyle(tmpl)}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition-all ${templateStyle === tmpl ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-secondary"}`}
                    >
                      {tmpl === "din-a4" ? "Standard A4" : tmpl === "europass" ? "Europass" : tmpl}
                    </button>
                  ))}
                </div>
              </div>

              {templateStyle !== "europass" && (
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1 whitespace-nowrap">
                    <Palette className="h-3.5 w-3.5" /> {t("cv.selectColor")}
                  </span>
                  <div className="flex gap-1.5">
                    {(Object.keys(ACCENT_COLORS) as AccentColorType[]).map((col) => (
                      <button
                        key={col}
                        onClick={() => setAccentColor(col)}
                        className={`h-5 w-5 rounded-full border border-black/10 transition-transform ${ACCENT_COLORS[col].primary} ${accentColor === col ? "scale-125 ring-2 ring-primary ring-offset-2" : "hover:scale-110"}`}
                        title={col}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {cvData ? (
        <div className="grid gap-6 lg:grid-cols-2 items-start relative">
          {/* Left Column: Form Editor */}
          <div className="no-print space-y-4 rounded-2xl border bg-card/60 backdrop-blur-xl border-white/20 dark:border-white/5 p-5 shadow-lg">
            <h2 className="text-sm font-semibold flex items-center gap-2 border-b pb-2">
              <User className="h-4 w-4 text-primary" /> Profile Editor
            </h2>

            {/* Personal Details Form */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                {t("cv.form.personal")}
              </h3>

              {/* Photo Upload */}
              <div className="space-y-1.5">
                <Label className="text-xs">{t("cv.form.photo")}</Label>
                <div className="flex items-center gap-3">
                  <div className="h-16 w-16 rounded-lg bg-muted border overflow-hidden flex items-center justify-center relative">
                    {cvPhoto ? (
                      <img
                        src={cvPhoto}
                        alt="Photo Preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-[10px] text-muted-foreground text-center px-1">
                        No Photo
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8"
                      onClick={() => photoInputRef.current?.click()}
                    >
                      {t("cv.form.photoBtn")}
                    </Button>
                    <input
                      type="file"
                      ref={photoInputRef}
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    {cvPhoto && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-8 text-destructive hover:bg-destructive/10"
                        onClick={() => setCvPhoto(null)}
                      >
                        {t("cv.form.remove")}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-[10px]">{t("settings.fullName")}</Label>
                  <Input
                    value={cvData.personalInfo.fullName}
                    onChange={(e) => updatePersonalInfo("fullName", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">{t("auth.email")}</Label>
                  <Input
                    value={cvData.personalInfo.email}
                    onChange={(e) => updatePersonalInfo("email", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">{t("settings.phone")}</Label>
                  <Input
                    value={cvData.personalInfo.phone}
                    onChange={(e) => updatePersonalInfo("phone", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">{t("settings.address")}</Label>
                  <Input
                    value={cvData.personalInfo.address}
                    onChange={(e) => updatePersonalInfo("address", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-[10px]">Website (LinkedIn, GitHub, Xing)</Label>
                  <Input
                    value={cvData.personalInfo.website || ""}
                    onChange={(e) => updatePersonalInfo("website", e.target.value)}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="space-y-1 border-t pt-4">
              <h3 className="text-xs font-bold text-primary uppercase tracking-wider mb-2">
                {t("cv.form.summary")}
              </h3>
              <Textarea
                value={cvData.professionalSummary}
                onChange={(e) => updateSummary(e.target.value)}
                rows={4}
                className="text-xs leading-relaxed"
              />
            </div>

            {/* Experience list */}
            <div className="space-y-3 border-t pt-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                  {t("cv.form.experience")}
                </h3>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={addExperience}
                  className="h-7 text-xs text-primary gap-1"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> {t("cv.form.add")}
                </Button>
              </div>

              {cvData.workExperience.map((exp, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-card/80 backdrop-blur shadow-sm rounded-lg border border-border/50 space-y-3 relative transition-all hover:shadow-md hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => removeExperience(idx)}
                    className="absolute right-2 top-2 h-6 w-6 text-destructive hover:bg-destructive/10 rounded-full flex items-center justify-center transition-colors"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-[9px]">Company</Label>
                      <Input
                        value={exp.company}
                        onChange={(e) => updateExperience(idx, "company", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Role</Label>
                      <Input
                        value={exp.position}
                        onChange={(e) => updateExperience(idx, "position", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Start Date</Label>
                      <Input
                        value={exp.startDate}
                        onChange={(e) => updateExperience(idx, "startDate", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">End Date</Label>
                      <Input
                        value={exp.endDate}
                        onChange={(e) => updateExperience(idx, "endDate", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-[9px]">Location</Label>
                      <Input
                        value={exp.location || ""}
                        onChange={(e) => updateExperience(idx, "location", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-[9px]">
                        Highlights (comma separated bullet points)
                      </Label>
                      <Textarea
                        value={exp.highlights.join(", ")}
                        onChange={(e) =>
                          updateExperience(
                            idx,
                            "highlights",
                            e.target.value
                              .split(",")
                              .map((h) => h.trim())
                              .filter(Boolean),
                          )
                        }
                        rows={2}
                        className="text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Education list */}
            <div className="space-y-3 border-t pt-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                  {t("cv.form.education")}
                </h3>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={addEducation}
                  className="h-7 text-xs text-primary gap-1"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> {t("cv.form.add")}
                </Button>
              </div>

              {cvData.education.map((edu, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-card/80 backdrop-blur shadow-sm rounded-lg border border-border/50 space-y-3 relative transition-all hover:shadow-md hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => removeEducation(idx)}
                    className="absolute right-2 top-2 h-6 w-6 text-destructive hover:bg-destructive/10 rounded-full flex items-center justify-center transition-colors"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </button>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-[9px]">Institution</Label>
                      <Input
                        value={edu.institution}
                        onChange={(e) => updateEducation(idx, "institution", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Degree / Study</Label>
                      <Input
                        value={edu.degree}
                        onChange={(e) => updateEducation(idx, "degree", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Grade (optional)</Label>
                      <Input
                        value={edu.grade || ""}
                        onChange={(e) => updateEducation(idx, "grade", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Start Date</Label>
                      <Input
                        value={edu.startDate}
                        onChange={(e) => updateEducation(idx, "startDate", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">End Date</Label>
                      <Input
                        value={edu.endDate}
                        onChange={(e) => updateEducation(idx, "endDate", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Skills */}
            <div className="space-y-3 border-t pt-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                  {t("cv.form.skills")}
                </h3>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={addSkill}
                  className="h-7 text-xs text-primary gap-1"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> {t("cv.form.add")}
                </Button>
              </div>

              {cvData.skills.map((skill, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-end p-2 border border-border/50 rounded-lg relative bg-card/80 backdrop-blur shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex-1 grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-[9px]">Category (e.g. Languages)</Label>
                      <Input
                        value={skill.category}
                        onChange={(e) => updateSkillCategory(idx, e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Skills (comma-separated)</Label>
                      <Input
                        value={skill.items.join(", ")}
                        onChange={(e) => updateSkillItems(idx, e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive"
                    onClick={() => removeSkill(idx)}
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Languages */}
            <div className="space-y-3 border-t pt-4">
              <div className="flex justify-between items-center">
                <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
                  {t("cv.form.languages")}
                </h3>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={addLanguage}
                  className="h-7 text-xs text-primary gap-1"
                >
                  <PlusCircle className="h-3.5 w-3.5" /> {t("cv.form.add")}
                </Button>
              </div>

              {cvData.languages.map((lang, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-end p-2 border border-border/50 rounded-lg bg-card/80 backdrop-blur shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
                >
                  <div className="flex-1 grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-[9px]">Language</Label>
                      <Input
                        value={lang.language}
                        onChange={(e) => updateLanguage(idx, "language", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[9px]">Proficiency (e.g. Native / C1)</Label>
                      <Input
                        value={lang.proficiency}
                        onChange={(e) => updateLanguage(idx, "proficiency", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive"
                    onClick={() => removeLanguage(idx)}
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Live A4 Preview sheet */}
          <div className="w-full overflow-x-auto p-4 flex justify-center bg-gray-100/50 rounded-2xl border items-start relative">
            <div className="no-print fixed bottom-8 right-8 flex gap-1 bg-white/90 backdrop-blur shadow-md border rounded-xl p-1 z-40">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-gray-500 hover:text-gray-900"
                onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <div className="flex items-center px-2 text-[11px] font-medium text-gray-700 min-w-[3rem] justify-center select-none">
                {Math.round(zoom * 100)}%
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-8 w-8 text-gray-500 hover:text-gray-900"
                onClick={() => setZoom((z) => Math.min(2, z + 0.1))}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
            </div>

            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                transition: "transform 0.2s ease-out",
              }}
              className="flex justify-center w-full origin-top"
            >
              <div
                id="cv-preview-a4"
                className={`print-container w-[210mm] min-h-[297mm] bg-white p-[18mm] text-black shadow-lg border border-gray-200 overflow-hidden relative flex flex-col justify-between ${templateStyle === "classic" ? "font-serif" : "font-sans"} text-sm leading-relaxed`}
              >
                {/* Content rendering based on Layout Style */}

                {templateStyle === "din-a4" && (
                  <div className="space-y-5 flex-1">
                    {/* DIN-A4 Structured Header */}
                    <div className="flex justify-between items-start border-b pb-4">
                      <div className="space-y-1">
                        <h1
                          className={`text-2xl font-bold uppercase tracking-wide ${themeColors.text}`}
                        >
                          {cvData.personalInfo.fullName}
                        </h1>
                        <div className="text-xs text-gray-500 space-y-1">
                          {cvData.personalInfo.address && <p>{cvData.personalInfo.address}</p>}
                          <p>
                            {[cvData.personalInfo.phone, cvData.personalInfo.email]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          {cvData.personalInfo.website && <p>{cvData.personalInfo.website}</p>}
                        </div>
                      </div>
                      {cvPhoto && (
                        <div
                          className={`h-28 w-20 border-2 ${themeColors.border} rounded-md overflow-hidden bg-muted shadow-sm shrink-0`}
                        >
                          <img src={cvPhoto} alt="Photo" className="h-full w-full object-cover" />
                        </div>
                      )}
                    </div>

                    {/* Profile Summary */}
                    {cvData.professionalSummary && (
                      <div className="space-y-1.5">
                        <h2
                          className={`text-xs font-bold uppercase tracking-wider border-l-4 ${themeColors.border} pl-2 ${themeColors.text}`}
                        >
                          {targetLang === "DE" ? "Kurzprofil" : "Summary"}
                        </h2>
                        <p className="text-xs text-gray-700 leading-relaxed text-justify">
                          {cvData.professionalSummary}
                        </p>
                      </div>
                    )}

                    {/* Work Experience with DIN-A4 Left column dates */}
                    {cvData.workExperience.length > 0 && (
                      <div className="space-y-2">
                        <h2
                          className={`text-xs font-bold uppercase tracking-wider border-l-4 ${themeColors.border} pl-2 ${themeColors.text}`}
                        >
                          {targetLang === "DE" ? "Berufserfahrung" : "Work Experience"}
                        </h2>
                        <div className="space-y-3.5">
                          {cvData.workExperience.map((exp, i) => (
                            <div key={i} className="grid grid-cols-10 gap-4">
                              <div className="col-span-3 text-xs text-gray-500 font-medium">
                                <p>
                                  {exp.startDate} - {exp.endDate}
                                </p>
                                {exp.location && (
                                  <p className="text-[10px] italic">{exp.location}</p>
                                )}
                              </div>
                              <div className="col-span-7 space-y-1">
                                <p className="text-xs font-bold text-gray-900">{exp.position}</p>
                                <p className={`text-xs font-semibold ${themeColors.text}`}>
                                  {exp.company}
                                </p>
                                {exp.highlights.length > 0 && (
                                  <ul className="list-disc pl-4 text-[11px] text-gray-600 space-y-1 mt-1 text-justify">
                                    {exp.highlights.map((h, j) => (
                                      <li key={j} className="leading-relaxed">
                                        {h}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Education */}
                    {cvData.education.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <h2
                          className={`text-xs font-bold uppercase tracking-wider border-l-4 ${themeColors.border} pl-2 ${themeColors.text}`}
                        >
                          {targetLang === "DE" ? "Ausbildung" : "Education"}
                        </h2>
                        <div className="space-y-3.5">
                          {cvData.education.map((edu, i) => (
                            <div key={i} className="grid grid-cols-10 gap-4">
                              <div className="col-span-3 text-xs text-gray-500 font-medium">
                                <p>
                                  {edu.startDate} - {edu.endDate}
                                </p>
                              </div>
                              <div className="col-span-7 space-y-0.5">
                                <p className="text-xs font-bold text-gray-900">{edu.degree}</p>
                                <p className="text-xs text-gray-700">{edu.institution}</p>
                                {edu.grade && (
                                  <p className="text-[10px] text-gray-500 font-medium">
                                    {targetLang === "DE" ? "Note" : "Grade"}: {edu.grade}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Skills Grid */}
                    {cvData.skills.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <h2
                          className={`text-xs font-bold uppercase tracking-wider border-l-4 ${themeColors.border} pl-2 ${themeColors.text}`}
                        >
                          {targetLang === "DE" ? "Kenntnisse" : "Skills"}
                        </h2>
                        <div className="grid grid-cols-10 gap-4">
                          <div className="col-span-10 space-y-1.5">
                            {cvData.skills.map((s, i) => (
                              <div key={i} className="text-xs grid grid-cols-10 gap-4">
                                <span className="col-span-3 font-semibold text-gray-700">
                                  {s.category}:
                                </span>
                                <span className="col-span-7 text-gray-600">
                                  {s.items.join(", ")}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Languages */}
                    {cvData.languages.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <h2
                          className={`text-xs font-bold uppercase tracking-wider border-l-4 ${themeColors.border} pl-2 ${themeColors.text}`}
                        >
                          {targetLang === "DE" ? "Sprachen" : "Languages"}
                        </h2>
                        <div className="grid grid-cols-10 gap-4">
                          <div className="col-span-10 text-xs space-y-1">
                            {cvData.languages.map((l, i) => (
                              <div key={i} className="grid grid-cols-10 gap-4">
                                <span className="col-span-3 font-semibold text-gray-700">
                                  {l.language}:
                                </span>
                                <span className="col-span-7 text-gray-600">{l.proficiency}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {templateStyle === "modern" && (
                  <div className="flex-1 flex gap-6 min-h-full">
                    {/* Left Column Accent Sidebar */}
                    <div
                      className="w-[60mm] -my-[18mm] -ml-[18mm] p-6 border-r shrink-0 space-y-6 flex flex-col items-center"
                      style={{
                        backgroundColor: "#313133",
                        color: "#e2e8f0",
                        borderColor: "rgba(255, 255, 255, 0.1)",
                      }}
                    >
                      {cvPhoto ? (
                        <div
                          className={`h-36 w-28 rounded-xl overflow-hidden bg-white shadow-md border-2 ${themeColors.border} mt-4`}
                        >
                          <img src={cvPhoto} alt="Photo" className="h-full w-full object-cover" />
                        </div>
                      ) : (
                        <div className="h-28 w-28 rounded-full bg-white flex items-center justify-center shadow-md border mt-4">
                          <User className={`h-12 w-12 ${themeColors.text}`} />
                        </div>
                      )}

                      {/* Contact details */}
                      <div className="w-full space-y-2 pt-4">
                        <h3
                          className={`text-xs font-bold uppercase tracking-wider border-b ${themeColors.border} pb-1 ${themeColors.text}`}
                        >
                          Contact
                        </h3>
                        <div
                          className="text-[10px] space-y-1.5 break-all leading-tight"
                          style={{ color: "#cbd5e1" }}
                        >
                          <p>{cvData.personalInfo.address}</p>
                          <p>{cvData.personalInfo.phone}</p>
                          <p>{cvData.personalInfo.email}</p>
                          {cvData.personalInfo.website && (
                            <p className="font-semibold" style={{ color: "#f8fafc" }}>
                              {cvData.personalInfo.website}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Skills section */}
                      {cvData.skills.length > 0 && (
                        <div className="w-full space-y-3">
                          <h3
                            className={`text-xs font-bold uppercase tracking-wider border-b ${themeColors.border} pb-1 ${themeColors.text}`}
                          >
                            Skills
                          </h3>
                          <div className="space-y-2">
                            {cvData.skills.map((s, i) => (
                              <div key={i} className="text-[10px]">
                                <p
                                  className="font-semibold leading-tight"
                                  style={{ color: "#f1f5f9" }}
                                >
                                  {s.category}
                                </p>
                                <p className="leading-tight mt-0.5" style={{ color: "#cbd5e1" }}>
                                  {s.items.join(", ")}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Languages section */}
                      {cvData.languages.length > 0 && (
                        <div className="w-full space-y-2">
                          <h3
                            className={`text-xs font-bold uppercase tracking-wider border-b ${themeColors.border} pb-1 ${themeColors.text}`}
                          >
                            Languages
                          </h3>
                          <div className="space-y-1.5">
                            {cvData.languages.map((l, i) => (
                              <div key={i} className="text-[10px] flex justify-between">
                                <span className="font-semibold" style={{ color: "#f1f5f9" }}>
                                  {l.language}
                                </span>
                                <span style={{ color: "#cbd5e1" }}>{l.proficiency}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Main Column */}
                    <div className="flex-1 space-y-4 pt-2">
                      <div className="space-y-1 pb-3 border-b-2">
                        <h1
                          className={`font-extrabold tracking-wide uppercase ${
                            cvData.personalInfo.fullName.length > 25
                              ? "text-xl"
                              : cvData.personalInfo.fullName.length > 20
                                ? "text-2xl"
                                : "text-3xl"
                          } ${themeColors.text}`}
                        >
                          {cvData.personalInfo.fullName}
                        </h1>
                        <p className="text-xs text-gray-500 font-bold tracking-widest uppercase">
                          {targetLang === "DE" ? "Lebenslauf" : "Resume"}
                        </p>
                      </div>

                      {/* Profile Summary */}
                      {cvData.professionalSummary && (
                        <div className="space-y-1.5">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900">
                            Summary
                          </h3>
                          <p className="text-[11px] text-gray-600 leading-relaxed text-justify">
                            {cvData.professionalSummary}
                          </p>
                        </div>
                      )}

                      {/* Work Experience */}
                      {cvData.workExperience.length > 0 && (
                        <div className="space-y-3">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900 pb-1 border-b">
                            Experience
                          </h3>
                          <div className="space-y-4">
                            {cvData.workExperience.map((exp, i) => (
                              <div key={i} className="space-y-1">
                                <div className="flex justify-between items-baseline gap-2">
                                  <p className="text-xs font-bold text-gray-900 break-words">
                                    {exp.position}
                                  </p>
                                  <span className="text-[10px] text-gray-500 font-medium shrink-0 whitespace-nowrap">
                                    {exp.startDate} - {exp.endDate}
                                  </span>
                                </div>
                                <div className="flex justify-between items-baseline text-[10px] gap-2">
                                  <span className={`font-semibold break-words ${themeColors.text}`}>
                                    {exp.company}
                                  </span>
                                  {exp.location && (
                                    <span className="text-gray-500 italic shrink-0 whitespace-nowrap">
                                      {exp.location}
                                    </span>
                                  )}
                                </div>
                                {exp.highlights.length > 0 && (
                                  <ul className="list-disc pl-4 text-[10px] text-gray-600 space-y-0.5 mt-1">
                                    {exp.highlights.map((h, j) => (
                                      <li key={j}>{h}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Education */}
                      {cvData.education.length > 0 && (
                        <div className="space-y-3 pt-1">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-900 pb-1 border-b">
                            Education
                          </h3>
                          <div className="space-y-3">
                            {cvData.education.map((edu, i) => (
                              <div key={i} className="space-y-0.5">
                                <div className="flex justify-between items-baseline gap-2">
                                  <p className="text-xs font-bold text-gray-900 break-words">
                                    {edu.degree}
                                  </p>
                                  <span className="text-[10px] text-gray-500 font-medium shrink-0 whitespace-nowrap">
                                    {edu.startDate} - {edu.endDate}
                                  </span>
                                </div>
                                <div className="flex justify-between items-baseline text-[10px] text-gray-700 gap-2">
                                  <span className="break-words">{edu.institution}</span>
                                  {edu.grade && (
                                    <span className="text-[9.5px] text-gray-500 shrink-0 whitespace-nowrap">
                                      Grade: {edu.grade}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {templateStyle === "classic" && (
                  <div className="space-y-6 flex-1">
                    {/* Classic Serif Centered Header */}
                    <div className="text-center space-y-1.5 pb-4 border-b">
                      <h1 className="text-3xl font-normal tracking-wide text-gray-900">
                        {cvData.personalInfo.fullName}
                      </h1>
                      <div className="text-xs text-gray-600 space-x-1.5 flex justify-center flex-wrap">
                        <span>{cvData.personalInfo.address}</span>
                        <span>•</span>
                        <span>{cvData.personalInfo.phone}</span>
                        <span>•</span>
                        <span className="font-semibold">{cvData.personalInfo.email}</span>
                        {cvData.personalInfo.website && (
                          <>
                            <span>•</span>
                            <span>{cvData.personalInfo.website}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Summary */}
                    {cvData.professionalSummary && (
                      <div className="space-y-1">
                        <h2
                          className={`text-xs font-bold uppercase tracking-widest text-center border-b pb-0.5 mb-1.5 ${themeColors.text}`}
                        >
                          Professional Summary
                        </h2>
                        <p className="text-xs text-gray-700 text-justify leading-relaxed text-justify">
                          {cvData.professionalSummary}
                        </p>
                      </div>
                    )}

                    {/* Experience */}
                    {cvData.workExperience.length > 0 && (
                      <div className="space-y-3">
                        <h2
                          className={`text-xs font-bold uppercase tracking-widest text-center border-b pb-0.5 mb-2 ${themeColors.text}`}
                        >
                          Professional Experience
                        </h2>
                        <div className="space-y-4">
                          {cvData.workExperience.map((exp, i) => (
                            <div key={i} className="space-y-1">
                              <div className="flex justify-between font-semibold text-xs text-gray-900 gap-2">
                                <span className="break-words">
                                  {exp.position}, {exp.company}
                                </span>
                                <span className="font-normal text-gray-600 shrink-0 whitespace-nowrap">
                                  {exp.startDate} – {exp.endDate}
                                </span>
                              </div>
                              {exp.location && (
                                <p className="text-[10px] text-gray-500 italic -mt-1">
                                  {exp.location}
                                </p>
                              )}
                              {exp.highlights.length > 0 && (
                                <ul className="list-disc pl-5 text-[11px] text-gray-700 space-y-1">
                                  {exp.highlights.map((h, j) => (
                                    <li key={j}>{h}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Education */}
                    {cvData.education.length > 0 && (
                      <div className="space-y-3">
                        <h2
                          className={`text-xs font-bold uppercase tracking-widest text-center border-b pb-0.5 mb-2 ${themeColors.text}`}
                        >
                          Education & Credentials
                        </h2>
                        <div className="space-y-3">
                          {cvData.education.map((edu, i) => (
                            <div key={i} className="space-y-0.5">
                              <div className="flex justify-between font-semibold text-xs text-gray-900 gap-2">
                                <span className="break-words">{edu.degree}</span>
                                <span className="font-normal text-gray-600 shrink-0 whitespace-nowrap">
                                  {edu.startDate} – {edu.endDate}
                                </span>
                              </div>
                              <div className="flex justify-between text-[11px] text-gray-600 gap-2">
                                <span className="break-words">{edu.institution}</span>
                                {edu.grade && (
                                  <span className="shrink-0 whitespace-nowrap">
                                    Grade: {edu.grade}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Skills & Languages */}
                    {(cvData.skills.length > 0 || cvData.languages.length > 0) && (
                      <div className="space-y-3">
                        <h2
                          className={`text-xs font-bold uppercase tracking-widest text-center border-b pb-0.5 mb-2 ${themeColors.text}`}
                        >
                          Skills & Personal Info
                        </h2>
                        <div className="text-xs text-gray-700 space-y-1.5">
                          {cvData.skills.map((s, i) => (
                            <div key={i} className="grid grid-cols-10">
                              <span className="col-span-3 font-semibold">{s.category}:</span>
                              <span className="col-span-7">{s.items.join(", ")}</span>
                            </div>
                          ))}
                          {cvData.languages.length > 0 && (
                            <div className="grid grid-cols-10 border-t pt-1.5">
                              <span className="col-span-3 font-semibold">Languages:</span>
                              <span className="col-span-7">
                                {cvData.languages
                                  .map((l) => `${l.language} (${l.proficiency})`)
                                  .join(", ")}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {templateStyle === "minimalist" && (
                  <div className="space-y-4 flex-1 text-xs">
                    {/* Minimalist Top header */}
                    <div className="flex justify-between items-baseline border-b pb-2">
                      <div>
                        <h1 className="text-lg font-bold tracking-tight text-gray-900">
                          {cvData.personalInfo.fullName}
                        </h1>
                      </div>
                      <div className="text-[10px] text-gray-500 flex gap-2">
                        <span>{cvData.personalInfo.email}</span>
                        <span>|</span>
                        <span>{cvData.personalInfo.phone}</span>
                        <span>|</span>
                        <span>{cvData.personalInfo.address}</span>
                      </div>
                    </div>

                    {/* Summary */}
                    {cvData.professionalSummary && (
                      <p className="text-[11px] text-gray-600 leading-relaxed italic text-justify">
                        {cvData.professionalSummary}
                      </p>
                    )}

                    {/* Experience */}
                    {cvData.workExperience.length > 0 && (
                      <div className="space-y-1.5">
                        <h3
                          className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${themeColors.text}`}
                        >
                          Experience
                        </h3>
                        <div className="space-y-2.5">
                          {cvData.workExperience.map((exp, i) => (
                            <div key={i} className="space-y-0.5">
                              <div className="flex justify-between font-bold text-gray-900 gap-2">
                                <span className="break-words">
                                  {exp.position},{" "}
                                  <span className="font-semibold text-gray-700">{exp.company}</span>
                                </span>
                                <span className="font-normal text-gray-500 text-[10px] shrink-0 whitespace-nowrap">
                                  {exp.startDate} - {exp.endDate}
                                </span>
                              </div>
                              {exp.highlights.length > 0 && (
                                <ul className="list-disc pl-4 text-[10px] text-gray-600 space-y-0.5">
                                  {exp.highlights.map((h, j) => (
                                    <li key={j}>{h}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Education */}
                    {cvData.education.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <h3
                          className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${themeColors.text}`}
                        >
                          Education
                        </h3>
                        <div className="space-y-2">
                          {cvData.education.map((edu, i) => (
                            <div key={i} className="flex justify-between text-gray-700 gap-2">
                              <div>
                                <span className="font-bold text-gray-900 break-words">
                                  {edu.degree}
                                </span>
                                , <span className="break-words">{edu.institution}</span>
                                {edu.grade && (
                                  <span className="text-gray-500 text-[10px] shrink-0 whitespace-nowrap">
                                    {" "}
                                    (Grade: {edu.grade})
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-gray-500 shrink-0 whitespace-nowrap">
                                {edu.startDate} - {edu.endDate}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Skills */}
                    {cvData.skills.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <h3
                          className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${themeColors.text}`}
                        >
                          Skills
                        </h3>
                        <div className="space-y-1">
                          {cvData.skills.map((s, i) => (
                            <div key={i} className="text-[10px] flex">
                              <span className="font-bold text-gray-700 w-24 shrink-0">
                                {s.category}:
                              </span>
                              <span className="text-gray-600">{s.items.join(", ")}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Languages */}
                    {cvData.languages.length > 0 && (
                      <div className="space-y-1">
                        <h3
                          className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${themeColors.text}`}
                        >
                          Languages
                        </h3>
                        <div className="flex gap-4">
                          {cvData.languages.map((l, i) => (
                            <div key={i} className="text-[10px]">
                              <span className="font-bold text-gray-700">{l.language}:</span>{" "}
                              <span className="text-gray-600">{l.proficiency}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {templateStyle === "europass" && (
                  <div className="flex-1 text-xs text-[#0E4194] font-sans">
                    {/* Europass Header */}
                    <div className="flex mb-6">
                      <div className="w-[30%]">
                        {cvPhoto && (
                          <img
                            src={cvPhoto}
                            className="h-24 w-20 object-cover border"
                            alt="photo"
                          />
                        )}
                      </div>
                      <div className="w-[70%]">
                        <h1 className="text-2xl font-bold tracking-tight text-[#0E4194]">
                          Curriculum Vitae
                        </h1>

                        <div className="mt-4 border-b-2 border-[#0E4194] pb-1">
                          <h2 className="text-sm font-bold">
                            {targetLang === "DE" ? "PERSÖNLICHE ANGABEN" : "PERSONAL INFORMATION"}
                          </h2>
                        </div>

                        <div className="mt-3 text-black">
                          <p className="font-bold text-base">{cvData.personalInfo.fullName}</p>
                          {cvData.personalInfo.address && (
                            <p className="text-gray-600 text-[11px] mt-1">
                              {cvData.personalInfo.address}
                            </p>
                          )}
                          <p className="text-gray-600 text-[11px]">
                            {[cvData.personalInfo.phone, cvData.personalInfo.email]
                              .filter(Boolean)
                              .join(" | ")}
                          </p>
                          {cvData.personalInfo.website && (
                            <p className="text-gray-600 text-[11px]">
                              {cvData.personalInfo.website}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Summary */}
                    {cvData.professionalSummary && (
                      <div className="flex mb-4">
                        <div className="w-[30%] border-r-2 border-[#0E4194] pr-4 text-right font-bold text-sm">
                          {targetLang === "DE" ? "PROFIL" : "PROFILE"}
                        </div>
                        <div className="w-[70%] pl-4 text-black text-[11px] text-justify">
                          {cvData.professionalSummary}
                        </div>
                      </div>
                    )}

                    {/* Experience */}
                    {cvData.workExperience.length > 0 && (
                      <div className="flex mb-4">
                        <div className="w-[30%] border-r-2 border-[#0E4194] pr-4 text-right font-bold text-sm">
                          {targetLang === "DE" ? "BERUFSERFAHRUNG" : "WORK EXPERIENCE"}
                        </div>
                        <div className="w-[70%] pl-4 text-black text-[11px] space-y-4">
                          {cvData.workExperience.map((exp, i) => (
                            <div key={i}>
                              <p className="text-gray-500 mb-1">
                                {exp.startDate} – {exp.endDate}
                              </p>
                              <p className="font-bold text-sm">{exp.position}</p>
                              <p className="text-gray-700">
                                {exp.company} {exp.location && `| ${exp.location}`}
                              </p>
                              <ul className="list-disc pl-4 text-gray-600 mt-1 space-y-0.5">
                                {exp.highlights.map((h, j) => (
                                  <li key={j}>{h}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Education */}
                    {cvData.education.length > 0 && (
                      <div className="flex mb-4">
                        <div className="w-[30%] border-r-2 border-[#0E4194] pr-4 text-right font-bold text-sm">
                          {targetLang === "DE"
                            ? "SCHUL- UND BERUFSBILDUNG"
                            : "EDUCATION AND TRAINING"}
                        </div>
                        <div className="w-[70%] pl-4 text-black text-[11px] space-y-4">
                          {cvData.education.map((edu, i) => (
                            <div key={i}>
                              <p className="text-gray-500 mb-1">
                                {edu.startDate} – {edu.endDate}
                              </p>
                              <p className="font-bold text-sm">{edu.degree}</p>
                              <p className="text-gray-700">{edu.institution}</p>
                              {edu.grade && (
                                <p className="text-gray-500 italic mt-0.5">Grade: {edu.grade}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Skills & Languages */}
                    {(cvData.skills.length > 0 || cvData.languages.length > 0) && (
                      <div className="flex mb-4">
                        <div className="w-[30%] border-r-2 border-[#0E4194] pr-4 text-right font-bold text-sm">
                          {targetLang === "DE" ? "PERSÖNLICHE FÄHIGKEITEN" : "PERSONAL SKILLS"}
                        </div>
                        <div className="w-[70%] pl-4 text-black text-[11px] space-y-3">
                          {cvData.languages.length > 0 && (
                            <div>
                              <p className="text-gray-500 mb-1">
                                {targetLang === "DE" ? "Sprachen" : "Languages"}
                              </p>
                              <p>
                                {cvData.languages
                                  .map((l) => `${l.language} (${l.proficiency})`)
                                  .join(", ")}
                              </p>
                            </div>
                          )}
                          {cvData.skills.map((s, i) => (
                            <div key={i}>
                              <p className="text-gray-500 mb-1">{s.category}</p>
                              <p>{s.items.join(", ")}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom PDF layout footer */}
                <div className="mt-8 border-t pt-2 flex justify-between items-center text-[9px] text-gray-400">
                  <span>
                    {cvData.personalInfo.fullName} · {targetLang === "DE" ? "Lebenslauf" : "Resume"}
                  </span>
                  <span>Page 1 / 1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="no-print flex flex-col items-center justify-center gap-6 rounded-2xl border bg-card/60 backdrop-blur-xl p-12 text-center shadow-lg border-white/20 dark:border-white/5 transition-all">
          <div className="rounded-full bg-primary/10 p-5 text-primary">
            <Languages className="h-10 w-10" />
          </div>
          <div className="max-w-md space-y-2">
            <h3 className="text-xl font-bold text-foreground">{t("cv.heroTitle")}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("cv.heroDesc")}</p>
          </div>

          <div className="w-full max-w-sm space-y-5 bg-background/50 p-6 rounded-xl border shadow-inner">
            <div className="space-y-2 text-left">
              <Label className="text-xs font-semibold text-muted-foreground">
                {t("cv.uploadCv")}
              </Label>
              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-surface px-4 py-3 text-sm text-foreground/80 hover:bg-secondary transition-colors focus-within:ring-2 focus-within:ring-primary/40">
                <span className="truncate flex-1">
                  {cvFile ? cvFile.name : t("ws.uploadResume")}
                </span>
                {uploadBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <Upload className="h-4 w-4 text-primary" />
                )}
                <input
                  type="file"
                  accept={ACCEPT}
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
              {cvFile && <p className="text-[10px] text-emerald-600 font-medium">✓ File ready</p>}
            </div>

            <div className="space-y-2 text-left">
              <Label className="text-xs font-semibold text-muted-foreground">
                {t("cv.targetLang")}
              </Label>
              <div className="flex gap-1 bg-muted p-1.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTargetLang("DE")}
                  className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${targetLang === "DE" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  German
                </button>
                <button
                  type="button"
                  onClick={() => setTargetLang("EN")}
                  className={`flex-1 rounded-md py-1.5 text-xs font-bold transition-all ${targetLang === "EN" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  English
                </button>
              </div>
            </div>

            <Button
              onClick={handleTranslate}
              disabled={translatingCv || !cvFile}
              size="lg"
              className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm transition-all"
            >
              {translatingCv ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" /> {t("cv.translating")}
                </>
              ) : (
                <>
                  <Languages className="h-5 w-5" /> {t("cv.translateBtn")}
                </>
              )}
            </Button>
          </div>
        </div>
      )}
      <PaywallModal open={paywall} onOpenChange={setPaywall} />
    </div>
  );
}
