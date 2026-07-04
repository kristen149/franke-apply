import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Chrome,
  Sparkles,
  User,
  Briefcase,
  GraduationCap,
  Wrench,
  Languages,
  Save,
  Plus,
  Trash2,
  UploadCloud,
  FileText,
  ArrowRight,
  MousePointerClick,
  Download,
  FileOutput,
} from "lucide-react";
import { parseCvToEuropass } from "@/lib/cvParser.functions";
import { EuropassCVPreview } from "@/components/EuropassCVPreview";

export const Route = createFileRoute("/1ClickApply")({
  component: OneClickApplyPage,
});

function OneClickApplyPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("personal");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [showLanding, setShowLanding] = useState(true);

  if (import.meta.env.PROD) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
          <div className="rounded-full bg-primary/10 p-6 mb-6">
            <MousePointerClick className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">1ClickApply</h1>
          <p className="text-xl text-muted-foreground max-w-md">
            This feature is coming soon! We are working hard to bring you the best auto-apply
            experience.
          </p>
        </div>
      </AppShell>
    );
  }

  // States
  const [personalInfo, setPersonalInfo] = useState<any>({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    address_line: "",
    city: "",
    postal_code: "",
    country: "",
    linkedin_url: "",
    website: "",
    availability: "",
    salary_expectation: "",
  });
  const [experiences, setExperiences] = useState<any[]>([]);
  const [educations, setEducations] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [languages, setLanguages] = useState<any[]>([]);

  useEffect(() => {
    if (user?.id) {
      loadAllData();
    }
  }, [user?.id]);

  const loadAllData = async () => {
    setFetching(true);
    try {
      const [pRes, expRes, eduRes, skillRes, langRes] = await Promise.all([
        supabase.from("cv_personal_info").select("*").eq("user_id", user?.id).maybeSingle(),
        supabase
          .from("cv_experience")
          .select("*")
          .eq("user_id", user?.id)
          .order("start_date", { ascending: false }),
        supabase
          .from("cv_education")
          .select("*")
          .eq("user_id", user?.id)
          .order("start_date", { ascending: false }),
        supabase.from("cv_skills").select("*").eq("user_id", user?.id),
        supabase.from("cv_languages").select("*").eq("user_id", user?.id),
      ]);

      if (pRes.data) setPersonalInfo(pRes.data);
      if (expRes.data) setExperiences(expRes.data);
      if (eduRes.data) setEducations(eduRes.data);
      if (skillRes.data) setSkills(skillRes.data);
      if (langRes.data) setLanguages(langRes.data);

      const hasData = !!pRes.data?.first_name || !!expRes.data?.length;
      if (hasData) {
        setShowLanding(false);
      }
    } catch (e) {
      console.error(e);
      toast.error("Failed to load some profile data.");
    } finally {
      setFetching(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (e.g., max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Photo must be less than 2MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const base64Url = ev.target?.result as string;
      setPersonalInfo({ ...personalInfo, photo_url: base64Url });
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const base64Url = ev.target?.result as string;
      const base64Data = base64Url.split(",")[1];
      if (!base64Data) return;

      setLoading(true);
      try {
        const parsed = await parseCvToEuropass({
          data: {
            file: {
              name: file.name,
              mimeType: file.type,
              data: base64Data,
            },
          },
        });

        // Delete old array data so we don't create duplicates on re-upload
        await Promise.all([
          supabase.from("cv_experience").delete().eq("user_id", user.id),
          supabase.from("cv_education").delete().eq("user_id", user.id),
          supabase.from("cv_skills").delete().eq("user_id", user.id),
          supabase.from("cv_languages").delete().eq("user_id", user.id),
        ]);

        // Save all to database immediately
        await supabase
          .from("cv_personal_info")
          .upsert({ ...parsed.personalInfo, user_id: user.id }, { onConflict: "user_id" });
        if (parsed.experience.length)
          await supabase
            .from("cv_experience")
            .insert(parsed.experience.map((x) => ({ ...x, user_id: user.id })));
        if (parsed.education.length)
          await supabase
            .from("cv_education")
            .insert(parsed.education.map((x) => ({ ...x, user_id: user.id })));
        if (parsed.skills.length)
          await supabase
            .from("cv_skills")
            .insert(parsed.skills.map((x) => ({ ...x, user_id: user.id })));
        if (parsed.languages.length)
          await supabase
            .from("cv_languages")
            .insert(parsed.languages.map((x) => ({ ...x, user_id: user.id })));

        // Update UI state with parsed data
        setPersonalInfo(parsed.personalInfo);
        setExperiences(parsed.experience);
        setEducations(parsed.education);
        setSkills(parsed.skills);
        setLanguages(parsed.languages);

        toast.success("CV parsed successfully!");
        setShowLanding(false);
      } catch (err: any) {
        toast.error(err.message || "Failed to parse CV");
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const savePersonalInfo = async () => {
    if (!user) return;

    if (personalInfo.phone && !/^[\d\s\+\-\(\)]*$/.test(personalInfo.phone)) {
      toast.error("Please enter a valid phone number (digits, spaces, +, -, () only).");
      return;
    }

    if (personalInfo.postal_code && !/^\d*$/.test(personalInfo.postal_code)) {
      toast.error("Please enter a valid numeric postal code.");
      return;
    }

    setLoading(true);
    try {
      const { data: existing } = await supabase
        .from("cv_personal_info")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (existing) {
        await supabase.from("cv_personal_info").update(personalInfo).eq("user_id", user.id);
      } else {
        await supabase.from("cv_personal_info").insert({ ...personalInfo, user_id: user.id });
      }
      toast.success("Personal information saved.");
      setActiveTab("experience");
    } catch (e: any) {
      toast.error(e.message || "Failed to save personal info");
    } finally {
      setLoading(false);
    }
  };

  const saveArrayData = async (tableName: string, data: any[], nextTab: string | null) => {
    if (!user) return;
    setLoading(true);
    try {
      await supabase.from(tableName).delete().eq("user_id", user.id);
      if (data.length > 0) {
        const insertData = data.map((item) => {
          const { id, created_at, updated_at, ...rest } = item;
          return { ...rest, user_id: user.id };
        });
        await supabase.from(tableName).insert(insertData);
      }
      toast.success("Section saved successfully.");
      if (nextTab) setActiveTab(nextTab);
    } catch (e: any) {
      toast.error(e.message || "Failed to save data");
    } finally {
      setLoading(false);
    }
  };

  const exportPDF = async () => {
    const element = document.getElementById("cv-preview-container");
    const wrapper = document.getElementById("cv-preview-wrapper");
    if (!element || !wrapper) {
      toast.error("Preview container not found.");
      return;
    }

    setLoading(true);
    toast.info("Generating PDF, please wait...");

    // Temporarily remove scaling for accurate snapshot
    const originalTransform = wrapper.style.transform;
    wrapper.style.transform = "none";

    try {
      // Dynamically import to avoid Vite ESM/CJS interop issues
      const { toPng } = await import("html-to-image");
      const { jsPDF } = await import("jspdf");

      const imgData = await toPng(element, {
        pixelRatio: 2,
        skipFonts: false,
        cacheBust: true, // Force browser to clear cached SVG clones and return fresh text/images
      });

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgHeight = (element.offsetHeight * pdfWidth) / element.offsetWidth;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
      heightLeft -= pageHeight;

      // Only add a new page if there's more than 5mm of overflow (prevents empty trailing pages)
      while (heightLeft > 5) {
        position = position - pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save("Europass_CV.pdf");
      toast.success("PDF Downloaded!");
    } catch (e: any) {
      console.error(e);
      toast.error(`Failed to generate PDF: ${e.message || "Unknown error"}`);
    } finally {
      wrapper.style.transform = originalTransform;
      setLoading(false);
    }
  };

  // Helpers to add new items
  const addExperience = () =>
    setExperiences([
      { title: "", employer: "", start_date: "", is_current: false },
      ...experiences,
    ]);
  const updateExperience = (index: number, field: string, value: any) => {
    const newArr = [...experiences];
    newArr[index] = { ...newArr[index], [field]: value };
    setExperiences(newArr);
  };
  const removeExperience = (index: number) =>
    setExperiences(experiences.filter((_, i) => i !== index));

  const addEducation = () =>
    setEducations([
      { title: "", institution: "", start_date: "", is_current: false },
      ...educations,
    ]);
  const updateEducation = (index: number, field: string, value: any) => {
    const newArr = [...educations];
    newArr[index] = { ...newArr[index], [field]: value };
    setEducations(newArr);
  };
  const removeEducation = (index: number) =>
    setEducations(educations.filter((_, i) => i !== index));

  const addSkill = () => setSkills([{ name: "", level: "Intermediate" }, ...skills]);
  const updateSkill = (index: number, field: string, value: any) => {
    const newArr = [...skills];
    newArr[index] = { ...newArr[index], [field]: value };
    setSkills(newArr);
  };
  const removeSkill = (index: number) => setSkills(skills.filter((_, i) => i !== index));

  const addLanguage = () => setLanguages([{ language: "", proficiency: "B2" }, ...languages]);
  const updateLanguage = (index: number, field: string, value: any) => {
    const newArr = [...languages];
    newArr[index] = { ...newArr[index], [field]: value };
    setLanguages(newArr);
  };
  const removeLanguage = (index: number) => setLanguages(languages.filter((_, i) => i !== index));

  if (!user) {
    return (
      <AppShell>
        <div className="flex min-h-[50vh] items-center justify-center">
          <p className="text-muted-foreground">Please log in to use 1ClickApply.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-[1200px] px-4 py-8 md:px-8">
        {/* Header Section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-3xl bg-gradient-to-br from-primary/10 via-background to-secondary/5 border border-primary/20 p-8 shadow-sm">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary mb-3">
              <Sparkles className="h-4 w-4" /> 1ClickApply
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Europass <span className="text-primary font-black">CV Builder</span>
            </h1>
            <p className="mt-2 text-muted-foreground max-w-xl">
              Complete your profile below. Your data is stored securely and will be used by our
              Chrome Extension to auto-fill job applications on LinkedIn, StepStone, Personio, and
              more.
            </p>
          </div>
          <div className="flex-shrink-0 flex flex-col sm:flex-row items-center gap-3">
            {!showLanding && (
              <Button
                onClick={() => setShowLanding(true)}
                variant="outline"
                size="lg"
                className="rounded-full shadow-sm gap-2"
              >
                <UploadCloud className="h-5 w-5" /> Import CV
              </Button>
            )}
            <Button
              size="lg"
              className="rounded-full shadow-lg gap-2 bg-foreground text-background hover:bg-foreground/90 transition-transform hover:scale-105"
            >
              <Chrome className="h-5 w-5" /> Install Chrome Extension
            </Button>
          </div>
        </div>

        {fetching ? (
          <div className="flex justify-center p-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : showLanding ? (
          <div className="grid gap-6 md:grid-cols-2 lg:gap-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* OPTION A: Upload CV */}
            <div className="group relative overflow-hidden rounded-3xl border border-border/50 bg-card/50 backdrop-blur-xl p-8 shadow-sm transition-all hover:shadow-md hover:border-primary/30 flex flex-col items-center text-center">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                <UploadCloud className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Import Existing CV</h2>
              <p className="mt-3 mb-8 text-sm text-muted-foreground max-w-sm">
                Upload your PDF or Word document. Our AI will automatically extract and parse your
                information.
              </p>

              <div className="relative mt-auto w-full">
                <Input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  className="absolute inset-0 w-full h-full !opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                  onChange={handleFileUpload}
                  disabled={loading}
                />
                <Button
                  className="w-full rounded-full gap-2 font-medium"
                  size="lg"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <FileText className="h-5 w-5" />
                  )}
                  {loading ? "Reading your CV..." : "Select File"}
                </Button>
              </div>
            </div>

            {/* OPTION B: Build from Scratch */}
            <div className="group relative overflow-hidden rounded-3xl border border-border/50 bg-card/50 backdrop-blur-xl p-8 shadow-sm transition-all hover:shadow-md hover:border-primary/30 flex flex-col items-center text-center">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                <Briefcase className="h-10 w-10" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Build from Scratch</h2>
              <p className="mt-3 mb-8 text-sm text-muted-foreground max-w-sm">
                Don't have a CV yet? Start with our interactive builder to create a professional,
                standardized Europass profile step by step.
              </p>
              <Button
                onClick={() => setShowLanding(false)}
                className="mt-auto w-full rounded-full gap-2 font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                size="lg"
              >
                <Briefcase className="h-5 w-5" /> Start Building
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-border/50 bg-card/50 backdrop-blur-xl shadow-xs overflow-hidden">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="flex flex-col md:flex-row min-h-[600px]"
            >
              <TabsList className="flex flex-col h-auto w-full md:w-64 bg-surface/50 border-r border-border/50 p-4 gap-2 justify-start items-stretch rounded-none">
                <TabsTrigger
                  value="personal"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground justify-start gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all"
                >
                  <User className="h-4 w-4" /> Personal Info
                </TabsTrigger>
                <TabsTrigger
                  value="experience"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground justify-start gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all"
                >
                  <Briefcase className="h-4 w-4" /> Work Experience
                </TabsTrigger>
                <TabsTrigger
                  value="education"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground justify-start gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all"
                >
                  <GraduationCap className="h-4 w-4" /> Education
                </TabsTrigger>
                <TabsTrigger
                  value="skills"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground justify-start gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all"
                >
                  <Wrench className="h-4 w-4" /> Skills
                </TabsTrigger>
                <TabsTrigger
                  value="languages"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground justify-start gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all"
                >
                  <Languages className="h-4 w-4" /> Languages
                </TabsTrigger>
                <div className="flex-1"></div>
                <TabsTrigger
                  value="export"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground justify-start gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all bg-primary/5 text-primary hover:bg-primary/10 mt-auto"
                >
                  <FileOutput className="h-4 w-4" /> Preview & Export
                </TabsTrigger>
              </TabsList>

              <div className="flex-1 p-6 md:p-10">
                {/* PERSONAL INFO */}
                <TabsContent
                  value="personal"
                  className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
                >
                  <div className="border-b border-border/50 pb-4">
                    <h2 className="text-2xl font-bold">Personal Information</h2>
                    <p className="text-sm text-muted-foreground">
                      This data is securely stored and used exclusively for your auto-fill
                      extensions.
                    </p>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2">
                    {/* PHOTO UPLOAD */}
                    <div className="space-y-3 sm:col-span-2 flex flex-col items-center sm:items-start">
                      <Label className="text-sm font-semibold">
                        Profile Photo (Bewerbungsfoto)
                      </Label>
                      <div className="flex items-center gap-6">
                        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-border/50 bg-surface/50 flex items-center justify-center shrink-0">
                          {personalInfo.photo_url ? (
                            <img
                              src={personalInfo.photo_url}
                              alt="Profile"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="h-10 w-10 text-muted-foreground/30" />
                          )}
                        </div>
                        <div className="flex flex-col gap-2 relative">
                          <Input
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          />
                          <Button variant="outline" className="gap-2 pointer-events-none">
                            <UploadCloud className="h-4 w-4" /> Upload Picture
                          </Button>
                          <p className="text-xs text-muted-foreground">
                            Recommended: Square image, max 2MB.
                          </p>
                          {personalInfo.photo_url && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive h-auto p-0 justify-start hover:bg-transparent hover:text-destructive/80 z-20 absolute -bottom-6"
                              onClick={() => setPersonalInfo({ ...personalInfo, photo_url: null })}
                            >
                              Remove Photo
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>First Name</Label>
                      <Input
                        value={personalInfo.first_name || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, first_name: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Last Name</Label>
                      <Input
                        value={personalInfo.last_name || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, last_name: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input
                        type="email"
                        value={personalInfo.email || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, email: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <Input
                        type="tel"
                        value={personalInfo.phone || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, phone: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label>Street Address</Label>
                      <Input
                        value={personalInfo.address_line || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, address_line: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Postal Code</Label>
                      <Input
                        type="tel"
                        value={personalInfo.postal_code || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, postal_code: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>City</Label>
                      <Input
                        value={personalInfo.city || ""}
                        onChange={(e) => setPersonalInfo({ ...personalInfo, city: e.target.value })}
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Country</Label>
                      <Input
                        value={personalInfo.country || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, country: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>LinkedIn URL</Label>
                      <Input
                        value={personalInfo.linkedin_url || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, linkedin_url: e.target.value })
                        }
                        placeholder="https://linkedin.com/in/..."
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Availability (Earliest Start)</Label>
                      <Input
                        type="date"
                        value={personalInfo.availability || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, availability: e.target.value })
                        }
                        className="bg-surface border-border/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Salary Expectation</Label>
                      <Input
                        type="number"
                        value={personalInfo.salary_expectation || ""}
                        onChange={(e) =>
                          setPersonalInfo({ ...personalInfo, salary_expectation: e.target.value })
                        }
                        placeholder="e.g. 70000"
                        className="bg-surface border-border/50"
                      />
                    </div>
                  </div>

                  <div className="pt-6 flex justify-end">
                    <Button
                      onClick={savePersonalInfo}
                      disabled={loading}
                      className="rounded-full px-8 gap-2 bg-primary"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}{" "}
                      Save & Continue
                    </Button>
                  </div>
                </TabsContent>

                {/* EXPERIENCE */}
                <TabsContent
                  value="experience"
                  className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
                >
                  <div className="border-b border-border/50 pb-4 flex justify-between items-center">
                    <div>
                      <h2 className="text-2xl font-bold">Work Experience</h2>
                      <p className="text-sm text-muted-foreground">
                        Add your professional history.
                      </p>
                    </div>
                    <Button
                      onClick={addExperience}
                      variant="outline"
                      className="rounded-full gap-2"
                    >
                      <Plus className="h-4 w-4" /> Add Job
                    </Button>
                  </div>

                  {experiences.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-border/50 rounded-2xl bg-surface/30">
                      <Briefcase className="h-10 w-10 text-muted-foreground/50 mb-3" />
                      <p className="font-medium text-foreground">No experience added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {experiences.map((exp, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-2xl border border-border/50 bg-surface/30 p-6 shadow-xs"
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-4 right-4 text-destructive hover:bg-destructive/10"
                            onClick={() => removeExperience(idx)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <div className="grid gap-4 sm:grid-cols-2 mr-8">
                            <div className="space-y-2">
                              <Label>Job Title</Label>
                              <Input
                                value={exp.title || ""}
                                onChange={(e) => updateExperience(idx, "title", e.target.value)}
                                placeholder="Software Engineer"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Employer / Company</Label>
                              <Input
                                value={exp.employer || ""}
                                onChange={(e) => updateExperience(idx, "employer", e.target.value)}
                                placeholder="Tech Corp"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Start Date</Label>
                              <Input
                                type="date"
                                value={exp.start_date || ""}
                                onChange={(e) =>
                                  updateExperience(idx, "start_date", e.target.value)
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>End Date</Label>
                              <Input
                                type="date"
                                value={exp.end_date || ""}
                                onChange={(e) => updateExperience(idx, "end_date", e.target.value)}
                                disabled={exp.is_current}
                              />
                              <label className="flex items-center gap-2 mt-2 text-sm text-muted-foreground cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={exp.is_current}
                                  onChange={(e) =>
                                    updateExperience(idx, "is_current", e.target.checked)
                                  }
                                  className="rounded border-border text-primary focus:ring-primary"
                                />
                                I currently work here
                              </label>
                            </div>
                            <div className="space-y-2 sm:col-span-2">
                              <Label>Description</Label>
                              <Textarea
                                rows={3}
                                value={exp.description || ""}
                                onChange={(e) =>
                                  updateExperience(idx, "description", e.target.value)
                                }
                                placeholder="Describe your responsibilities..."
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-6 flex justify-end">
                    <Button
                      onClick={() => saveArrayData("cv_experience", experiences, "education")}
                      disabled={loading}
                      className="rounded-full px-8 gap-2 bg-primary"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}{" "}
                      Save & Continue
                    </Button>
                  </div>
                </TabsContent>

                {/* EDUCATION */}
                <TabsContent
                  value="education"
                  className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
                >
                  <div className="border-b border-border/50 pb-4 flex justify-between items-center">
                    <div>
                      <h2 className="text-2xl font-bold">Education</h2>
                      <p className="text-sm text-muted-foreground">Add your academic background.</p>
                    </div>
                    <Button onClick={addEducation} variant="outline" className="rounded-full gap-2">
                      <Plus className="h-4 w-4" /> Add Degree
                    </Button>
                  </div>

                  {educations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-border/50 rounded-2xl bg-surface/30">
                      <GraduationCap className="h-10 w-10 text-muted-foreground/50 mb-3" />
                      <p className="font-medium text-foreground">No education added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-8">
                      {educations.map((edu, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-2xl border border-border/50 bg-surface/30 p-6 shadow-xs"
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-4 right-4 text-destructive hover:bg-destructive/10"
                            onClick={() => removeEducation(idx)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <div className="grid gap-4 sm:grid-cols-2 mr-8">
                            <div className="space-y-2">
                              <Label>Degree / Field of Study</Label>
                              <Input
                                value={edu.title || ""}
                                onChange={(e) => updateEducation(idx, "title", e.target.value)}
                                placeholder="BSc Computer Science"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Institution</Label>
                              <Input
                                value={edu.institution || ""}
                                onChange={(e) =>
                                  updateEducation(idx, "institution", e.target.value)
                                }
                                placeholder="University Name"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Start Date</Label>
                              <Input
                                type="date"
                                value={edu.start_date || ""}
                                onChange={(e) => updateEducation(idx, "start_date", e.target.value)}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>End Date (or Expected)</Label>
                              <Input
                                type="date"
                                value={edu.end_date || ""}
                                onChange={(e) => updateEducation(idx, "end_date", e.target.value)}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-6 flex justify-end">
                    <Button
                      onClick={() => saveArrayData("cv_education", educations, "skills")}
                      disabled={loading}
                      className="rounded-full px-8 gap-2 bg-primary"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}{" "}
                      Save & Continue
                    </Button>
                  </div>
                </TabsContent>

                {/* SKILLS & LANGUAGES (Combined in one view for simplicity or kept separate based on tabs) */}
                <TabsContent
                  value="skills"
                  className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
                >
                  <div className="border-b border-border/50 pb-4 flex justify-between items-center">
                    <div>
                      <h2 className="text-2xl font-bold">Skills</h2>
                      <p className="text-sm text-muted-foreground">
                        List your top professional skills.
                      </p>
                    </div>
                    <Button onClick={addSkill} variant="outline" className="rounded-full gap-2">
                      <Plus className="h-4 w-4" /> Add Skill
                    </Button>
                  </div>

                  {skills.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-border/50 rounded-2xl bg-surface/30">
                      <Wrench className="h-10 w-10 text-muted-foreground/50 mb-3" />
                      <p className="font-medium text-foreground">No skills added yet</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {skills.map((skill, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-2xl border border-border/50 bg-surface/30 p-4 flex flex-col gap-3"
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6 text-destructive hover:bg-destructive/10"
                            onClick={() => removeSkill(idx)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                          <div className="space-y-1.5 mr-6">
                            <Label className="text-xs text-muted-foreground">Skill Name</Label>
                            <Input
                              value={skill.name || ""}
                              onChange={(e) => updateSkill(idx, "name", e.target.value)}
                              placeholder="e.g. React"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs text-muted-foreground">Proficiency</Label>
                            <Select
                              value={skill.level || "Intermediate"}
                              onValueChange={(val) => updateSkill(idx, "level", val)}
                            >
                              <SelectTrigger className="h-8 text-sm">
                                <SelectValue placeholder="Select level" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Beginner">Beginner</SelectItem>
                                <SelectItem value="Intermediate">Intermediate</SelectItem>
                                <SelectItem value="Advanced">Advanced</SelectItem>
                                <SelectItem value="Expert">Expert</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-6 flex justify-end">
                    <Button
                      onClick={() => saveArrayData("cv_skills", skills, "languages")}
                      disabled={loading}
                      className="rounded-full px-8 gap-2 bg-primary"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}{" "}
                      Save & Continue
                    </Button>
                  </div>
                </TabsContent>

                {/* LANGUAGES */}
                <TabsContent
                  value="languages"
                  className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500"
                >
                  <div className="border-b border-border/50 pb-4 flex justify-between items-center">
                    <div>
                      <h2 className="text-2xl font-bold">Languages</h2>
                      <p className="text-sm text-muted-foreground">List the languages you speak.</p>
                    </div>
                    <Button onClick={addLanguage} variant="outline" className="rounded-full gap-2">
                      <Plus className="h-4 w-4" /> Add Language
                    </Button>
                  </div>

                  {languages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-border/50 rounded-2xl bg-surface/30">
                      <Languages className="h-10 w-10 text-muted-foreground/50 mb-3" />
                      <p className="font-medium text-foreground">No languages added yet</p>
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {languages.map((lang, idx) => (
                        <div
                          key={idx}
                          className="relative rounded-2xl border border-border/50 bg-surface/30 p-4 flex flex-col gap-3"
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6 text-destructive hover:bg-destructive/10"
                            onClick={() => removeLanguage(idx)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                          <div className="space-y-1.5 mr-6">
                            <Label className="text-xs text-muted-foreground">Language</Label>
                            <Input
                              value={lang.language || ""}
                              onChange={(e) => updateLanguage(idx, "language", e.target.value)}
                              placeholder="e.g. German"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs text-muted-foreground">Level (CEFR)</Label>
                            <Select
                              value={lang.proficiency || "B2"}
                              onValueChange={(val) => updateLanguage(idx, "proficiency", val)}
                            >
                              <SelectTrigger className="h-8 text-sm">
                                <SelectValue placeholder="Select level" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="A1">A1 (Beginner)</SelectItem>
                                <SelectItem value="A2">A2 (Elementary)</SelectItem>
                                <SelectItem value="B1">B1 (Intermediate)</SelectItem>
                                <SelectItem value="B2">B2 (Upper Intermediate)</SelectItem>
                                <SelectItem value="C1">C1 (Advanced)</SelectItem>
                                <SelectItem value="C2">C2 (Mastery)</SelectItem>
                                <SelectItem value="Native">Native Speaker</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-6 flex justify-end">
                    <Button
                      onClick={() => saveArrayData("cv_languages", languages, null)}
                      disabled={loading}
                      className="rounded-full px-8 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}{" "}
                      Finish Setup
                    </Button>
                  </div>
                </TabsContent>

                {/* EXPORT */}
                <TabsContent
                  value="export"
                  className="m-0 space-y-6 animate-in fade-in slide-in-from-right-4 duration-500 flex flex-col h-full"
                >
                  <div className="border-b border-border/50 pb-4 flex justify-between items-center">
                    <div>
                      <h2 className="text-2xl font-bold">Preview & Export</h2>
                      <p className="text-sm text-muted-foreground">
                        Download your standard Europass CV as a PDF.
                      </p>
                    </div>
                    <Button
                      onClick={exportPDF}
                      disabled={loading}
                      size="lg"
                      className="rounded-full gap-2 shadow-lg hover:scale-105 transition-transform bg-primary text-white"
                    >
                      {loading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Download className="h-5 w-5" />
                      )}{" "}
                      Download as PDF
                    </Button>
                  </div>

                  <div className="flex-1 overflow-auto rounded-xl border border-border/50 bg-gray-50/50 flex justify-center py-8">
                    {/* The preview component scaled or contained */}
                    <div
                      id="cv-preview-wrapper"
                      className="shadow-2xl overflow-hidden ring-1 ring-black/5"
                      style={{ transformOrigin: "top center", transform: "scale(0.85)" }}
                    >
                      <EuropassCVPreview
                        personalInfo={personalInfo}
                        experiences={experiences}
                        educations={educations}
                        skills={skills}
                        languages={languages}
                      />
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        )}
      </div>
    </AppShell>
  );
}
