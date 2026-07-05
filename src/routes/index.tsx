import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Loader2,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  FileText,
  Languages,
  TrendingUp,
  Users,
  ShieldCheck,
  Building2,
  Euro,
  Zap,
  Award,
  MessageSquare,
  ArrowUpRight,
  Check,
  Star,
  ChevronRight,
  LayoutDashboard,
  CalendarClock,
  Send,
  AlertCircle,
  BookOpen,
  ExternalLink,
  Globe,
  Landmark,
  Briefcase,
  ZoomIn,
  ChevronLeft,
  X,
  Linkedin,
  Radar,
  Trello,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { AppShell } from "@/components/AppShell";
import { KanbanBoard } from "@/components/KanbanBoard";
import { AddJobDialog } from "@/components/AddJobDialog";
import { JobSearchDialog } from "@/components/JobSearchDialog";
import { Logo } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { JobAlertsFeed } from "@/components/JobAlertsFeed";
import { JobAlertPreferences } from "@/components/JobAlertPreferences";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { z } from "zod";

import success1 from "@/assets/success/success1.png";
import success2 from "@/assets/success/success2.png";
import success3 from "@/assets/success/success3.png";
import success4 from "@/assets/success/success4.png";
import success5 from "@/assets/success/success5.png";
import success6 from "@/assets/success/success6.png";
import success7 from "@/assets/success/success7.png";
import success8 from "@/assets/success/success8.png";
import success9 from "@/assets/success/success9.png";
import success10 from "@/assets/success/success10.png";

import bmwLogo from "@/assets/logo/BMW.svg";
import check24Logo from "@/assets/logo/Logo_CHECK24.png";
import mediaMarktLogo from "@/assets/logo/Media_Markt_logo.svg.webp";
import pwcLogo from "@/assets/logo/PricewaterhouseCoopers_Logo.svg.webp";
import audiLogo from "@/assets/logo/Audi.svg";
import netzschLogo from "@/assets/logo/Netzsch.png";

const dashboardSearchSchema = z.object({
  tab: z.enum(["tracker", "alerts"]).optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: (search) => dashboardSearchSchema.parse(search),
  component: IndexRoute,
  ssr: false,
});

function IndexRoute() {
  const { user, ready } = useAuth();
  const { tab } = Route.useSearch();
  const navigate = useNavigate();

  useEffect(() => {
    if (ready && user && !tab) {
      navigate({ to: "/", search: { tab: "tracker" }, replace: true });
    }
  }, [ready, user, tab, navigate]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // If authenticated, render internal workstation dashboard; otherwise show marketing landing page
  if (!user) return <PublicLandingPage />;

  return <DashboardPage defaultTab={tab || "tracker"} />;
}

/* -------------------------------------------------------------------------- */
/*                            PUBLIC LANDING PAGE                             */
/* -------------------------------------------------------------------------- */

function PublicLandingPage() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<
    "kanban" | "jobsearch" | "ats" | "translate" | "salary"
  >("kanban");
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const successImages = [
    { src: success1, alt: "Candidate success story 1" },
    { src: success2, alt: "Candidate success story 2" },
    { src: success3, alt: "Candidate success story 3" },
    { src: success4, alt: "Candidate success story 4" },
    { src: success5, alt: "Candidate success story 5" },
    { src: success6, alt: "Candidate success story 6" },
    { src: success7, alt: "Candidate success story 7" },
    { src: success8, alt: "Candidate success story 8" },
    { src: success9, alt: "Candidate success story 9" },
    { src: success10, alt: "Candidate success story 10" },
  ];

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) => (prev !== null ? (prev + 1) % successImages.length : null));
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev !== null ? (prev - 1 + successImages.length) % successImages.length : null,
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxIndex]);

  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightboxIndex]);

  // Auto-cycle tabs for dynamic animation effect
  useEffect(() => {
    if (!isAutoCycling) return;
    const tabs: ("kanban" | "jobsearch" | "ats" | "translate" | "salary")[] = [
      "kanban",
      "jobsearch",
      "ats",
      "translate",
      "salary",
    ];
    const interval = setInterval(() => {
      setActiveTab((prev) => {
        const idx = tabs.indexOf(prev);
        return tabs[(idx + 1) % tabs.length];
      });
    }, 4500);
    return () => clearInterval(interval);
  }, [isAutoCycling]);

  const handleTabClick = (tab: "kanban" | "jobsearch" | "ats" | "translate" | "salary") => {
    setActiveTab(tab);
    setIsAutoCycling(false); // Pause auto cycle on manual interaction
  };

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20">
      {/* Navigation Header */}
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-2.5 sm:px-4 md:px-8">
          <Link to="/" className="flex items-center gap-1.5">
            <Logo className="h-6 sm:h-7 w-auto" />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <a
              href="#features"
              onClick={(e) => scrollToSection(e, "features")}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("landing.nav.features")}
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => scrollToSection(e, "how-it-works")}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("landing.nav.howItWorks")}
            </a>
            <a
              href="#community"
              onClick={(e) => scrollToSection(e, "community")}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("landing.nav.community")}
            </a>
            <a
              href="#success-stories"
              onClick={(e) => scrollToSection(e, "success-stories")}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("landing.nav.successStories")}
            </a>
            <Link
              to="/pricing"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("landing.nav.pricing")}
            </Link>
            <Link
              to="/blog"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Blog
            </Link>
            <a
              href="#faq"
              onClick={(e) => scrollToSection(e, "faq")}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("landing.nav.faq")}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <LangSwitcher />
            <Link to="/auth">
              <Button
                size="sm"
                className="bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm px-2.5 sm:px-3"
              >
                {t("landing.nav.signin")}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 md:pt-20 md:pb-32">
        {/* Background glow accents */}
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]" />
        <div className="pointer-events-none absolute top-1/3 -right-20 h-80 w-80 rounded-full bg-amber-500/10 blur-[100px]" />

        <div className="mx-auto max-w-7xl px-4 text-center md:px-8">
          {/*<div className="mx-auto flex max-w-fit items-center gap-2 rounded-full border bg-card/60 px-4 py-1.5 text-xs font-medium backdrop-blur shadow-sm">
            <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-muted-foreground">{t("landing.hero.badge")}</span>
            <span className="text-muted-foreground/40">•</span>
          </div>*/}

          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight md:text-6xl lg:text-7xl">
            {t("landing.hero.title1")}
            <span className="bg-gradient-to-r from-primary via-[#f08434] to-amber-500 bg-clip-text text-transparent">
              frankeApply
            </span>
          </h1>

          <div className="mx-auto mt-8 max-w-3xl space-y-5">
            {/* Storytelling inner monologue */}
            <div className="flex flex-col items-center space-y-2.5 text-center">
              <div>
                <span className="inline-block rounded-md bg-[#ffe8dc] dark:bg-amber-950/60 px-3.5 py-1 text-base md:text-lg font-medium italic text-[#7c2d12] dark:text-amber-200">
                  {t("landing.hero.m1")}
                </span>
              </div>
              <div>
                <span className="inline-block rounded-md bg-[#ffe8dc] dark:bg-amber-950/60 px-3.5 py-1 text-base md:text-lg font-medium italic text-[#7c2d12] dark:text-amber-200">
                  {t("landing.hero.m2")}
                </span>
              </div>
              <div>
                <span className="inline-block rounded-md bg-[#ffe8dc] dark:bg-amber-950/60 px-3.5 py-1 text-base md:text-lg font-medium italic text-[#7c2d12] dark:text-amber-200">
                  {t("landing.hero.m3")}
                </span>
              </div>
              <div>
                <span className="inline-block rounded-md bg-[#ffe8dc] dark:bg-amber-950/60 px-3.5 py-1 text-base md:text-lg font-medium italic text-[#7c2d12] dark:text-amber-200">
                  {t("landing.hero.m4")}
                </span>
              </div>
              <div>
                <span className="inline-block rounded-md bg-[#ffe8dc] dark:bg-amber-950/60 px-3.5 py-1 text-base md:text-lg font-medium italic text-[#7c2d12] dark:text-amber-200">
                  {t("landing.hero.m5")}
                </span>
              </div>
            </div>

            {/* Transition & solution */}
            <div className="space-y-2 text-center">
              <p className="text-base sm:text-lg md:text-xl font-bold text-foreground tracking-tight text-justify [text-align-last:center] mx-auto">
                {t("landing.hero.trans1")}{" "}
                <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent">
                  {t("landing.hero.trans2")}
                </span>
              </p>
              <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                {t("landing.hero.sub")}
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link to="/auth" className="w-full sm:w-auto">
              <Button
                size="lg"
                className="w-full gap-2 bg-primary px-8 text-base font-semibold text-primary-foreground hover:bg-primary-hover shadow-lg shadow-primary/25 sm:w-auto"
              >
                {t("landing.hero.cta")}
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="/pricing" className="w-full sm:w-auto"></Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" /> {t("landing.hero.trust1")}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" /> {t("landing.hero.trust2")}
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" /> {t("landing.hero.trust3")}
            </span>
          </div>

          {/* Dynamic Interactive Workstation Preview / Animation matching frankeApply UI */}
          <div className="mt-14 overflow-hidden rounded-2xl border bg-card/90 p-3 shadow-2xl backdrop-blur md:p-6 text-left">
            {/* Interactive Preview Tabs */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => handleTabClick("kanban")}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${activeTab === "kanban" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  {t("landing.sim.tabKanban")}
                </button>
                <button
                  onClick={() => handleTabClick("jobsearch")}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${activeTab === "jobsearch" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  <Search className="h-3.5 w-3.5" />
                  {t("landing.sim.tabJobsearch")}
                </button>
                <button
                  onClick={() => handleTabClick("ats")}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${activeTab === "ats" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {t("landing.sim.tabAts")}
                </button>
                <button
                  onClick={() => handleTabClick("translate")}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${activeTab === "translate" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  <Languages className="h-3.5 w-3.5" />
                  {t("landing.sim.tabTranslate")}
                </button>
                <button
                  onClick={() => handleTabClick("salary")}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${activeTab === "salary" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                >
                  <Euro className="h-3.5 w-3.5" />
                  {t("landing.sim.tabSalary")}
                </button>
              </div>
              <div className="hidden items-center gap-1.5 text-xs text-muted-foreground md:flex">
                <span
                  className={`h-2 w-2 rounded-full ${isAutoCycling ? "bg-emerald-500 animate-ping" : "bg-amber-500"}`}
                />
                <span>{isAutoCycling ? t("landing.sim.live") : t("landing.sim.view")}</span>
              </div>
            </div>

            {/* Tab Display Area matching frankeApply Kanban and Workstation UI design */}
            <div className="relative min-h-[380px] rounded-xl border bg-background/80 p-4 md:p-6 shadow-inner">
              {activeTab === "kanban" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        Application Kanban Tracker
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Seamless integration between job search and your Kanban board
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs bg-primary/5">
                      5 Active Stages
                    </Badge>
                  </div>

                  {/* Authentic frankeApply 5-Column Kanban Board Layout */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {/* Wishlist Column */}
                    <div className="rounded-2xl border bg-card p-3 shadow-soft">
                      <div className="mb-3 flex items-center justify-between px-1">
                        <h4 className="text-xs font-semibold text-foreground">Wishlist</h4>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          2
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="group cursor-pointer rounded-xl border bg-card p-3 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Building2 className="h-3 w-3" /> Zalando
                          </div>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            Product Manager
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                              €70k–85k
                            </span>
                            <Sparkles className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                          </div>
                        </div>
                        <div className="group cursor-pointer rounded-xl border bg-card p-3 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Building2 className="h-3 w-3" /> N26
                          </div>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            Frontend Developer
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Applied Column */}
                    <div className="rounded-2xl border border-primary/30 bg-primary-soft/30 p-3 shadow-soft">
                      <div className="mb-3 flex items-center justify-between px-1">
                        <h4 className="text-xs font-semibold text-primary">Applied</h4>
                        <span className="rounded-full bg-primary text-primary-foreground px-2 py-0.5 text-[11px] font-medium">
                          1
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="group cursor-pointer rounded-xl border border-primary/40 bg-card p-3 shadow-card transition-all hover:-translate-y-0.5">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Building2 className="h-3 w-3" /> SAP
                          </div>
                          <p className="mt-1 text-xs font-semibold text-foreground">
                            Software Engineer
                          </p>
                          <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                            <Send className="h-3 w-3" /> 2 days ago
                          </div>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                              ATS · 92%
                            </span>
                            <Sparkles className="h-3.5 w-3.5 text-primary" />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Interviewing Column */}
                    <div className="rounded-2xl border bg-card p-3 shadow-soft">
                      <div className="mb-3 flex items-center justify-between px-1">
                        <h4 className="text-xs font-semibold text-foreground">Interviewing</h4>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          1
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="group cursor-pointer rounded-xl border bg-card p-3 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Building2 className="h-3 w-3" /> BMW Group
                          </div>
                          <p className="mt-1 text-xs font-semibold text-foreground">Data Analyst</p>
                          <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-[10px] font-medium text-primary">
                            <CalendarClock className="h-3 w-3" /> Tomorrow, 14:00
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Offers Column */}
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/20 p-3 shadow-soft">
                      <div className="mb-3 flex items-center justify-between px-1">
                        <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Offers
                        </h4>
                        <span className="rounded-full bg-emerald-500 text-white px-2 py-0.5 text-[11px] font-medium">
                          1
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        <div className="group cursor-pointer rounded-xl border border-emerald-500/30 bg-card p-3 shadow-card transition-all hover:-translate-y-0.5">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                            <Building2 className="h-3 w-3" /> Siemens
                          </div>
                          <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            UX Researcher
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                              Offer Received
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Rejected Column */}
                    <div className="rounded-2xl border bg-card/60 p-3 shadow-soft opacity-75">
                      <div className="mb-3 flex items-center justify-between px-1">
                        <h4 className="text-xs font-semibold text-muted-foreground">Rejected</h4>
                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          0
                        </span>
                      </div>
                      <div className="min-h-20 flex items-center justify-center rounded-xl border border-dashed text-[11px] text-muted-foreground/60">
                        No rejected applications
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "jobsearch" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="border-b border-border pb-3">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                      {t("landing.sim.jobsearchTitle")}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t("landing.sim.jobsearchSub")}
                    </p>
                  </div>

                  <div className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
                    <div className="grid gap-3 md:grid-cols-[1fr_200px]">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Role / Keyword</Label>
                        <Input
                          value="Software Engineer (m/w/d)"
                          readOnly
                          className="h-8 text-xs bg-muted/20"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">City / Location</Label>
                        <Input value="München" readOnly className="h-8 text-xs bg-muted/20" />
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                          Sources:
                        </span>
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                          <Checkbox checked disabled />
                          <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                          Company Portals
                        </label>
                      </div>
                      <Button
                        size="sm"
                        className="w-full sm:w-auto h-7 gap-1.5 text-xs bg-primary text-primary-foreground justify-center"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        Search Jobs
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between border-y border-border/60 bg-muted/20 px-3 py-2 text-xs rounded-lg">
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <span className="font-semibold text-foreground">3 suggestions</span>
                      <span className="text-muted-foreground">· 1 added, 0 dismissed</span>
                    </div>
                    <Button variant="outline" size="sm" className="h-6 gap-1 text-[11px] w-full sm:w-auto justify-center">
                      <Plus className="h-3 w-3" /> Add all to Kanban
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row w-full gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 transition-all">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="gap-1 border-border/60 py-0.5 text-[10px] font-normal text-muted-foreground whitespace-nowrap"
                          >
                            <Landmark className="h-2.5 w-2.5" />
                            Bundesagentur für Arbeit
                          </Badge>
                          <span className="text-[10px] text-muted-foreground/60 font-medium">2d ago</span>
                        </div>

                        <div>
                          <p className="text-[13px] sm:text-sm font-semibold leading-snug text-foreground">
                            Senior React & Frontend Engineer
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground font-medium">
                            Siemens Healthineers · Erlangen / München
                          </p>
                        </div>

                        <div className="mt-2 rounded-lg bg-card/90 border border-primary/20 p-2.5 text-[11px] space-y-1 shadow-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-primary flex items-center gap-1">
                              HR Recruiter Contact
                            </span>
                            <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded">
                              Auto-Extracted
                            </span>
                          </div>
                          <p className="text-foreground font-medium">
                            HR Talent Acquisition Team ·{" "}
                            <span className="text-primary hover:underline">
                              recruiting@company-domain.de
                            </span>
                          </p>
                        </div>

                        <a className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary/70 hover:text-primary cursor-pointer">
                          View posting on BA Portal <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>

                      <div className="flex sm:w-[100px] sm:shrink-0 flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                        <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary whitespace-nowrap">
                          <Check className="h-3 w-3" /> Added
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row w-full gap-3 rounded-xl border border-border bg-card p-3.5 transition-all hover:bg-muted/30">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className="gap-1 border-border/60 py-0.5 text-[10px] font-normal text-muted-foreground whitespace-nowrap"
                          >
                            <Globe className="h-2.5 w-2.5" />
                            Company Portal
                          </Badge>
                          <span className="text-[10px] text-muted-foreground/60 font-medium">1d ago</span>
                        </div>

                        <div>
                          <p className="text-[13px] sm:text-sm font-semibold leading-snug text-foreground">
                            Fullstack Web Developer (m/w/d)
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground font-medium">
                            BMW Group · München HQ
                          </p>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                          Entwicklung moderner Cloud-Anwendungen mit React, TypeScript und Python.
                          Zusammenarbeit in agilen Teams zur Gestaltung digitaler Services...
                        </p>
                        <a className="mt-2 inline-flex items-center gap-1 text-[11px] text-primary/70 hover:text-primary cursor-pointer">
                          View posting on BMW Careers <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>

                      <div className="flex sm:w-[100px] sm:shrink-0 flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/40">
                        <Button
                          size="sm"
                          className="h-7 gap-1 px-3 text-xs whitespace-nowrap bg-primary text-primary-foreground"
                        >
                          <Plus className="h-3 w-3" /> Add
                        </Button>
                        <button className="text-xs text-muted-foreground/70 hover:text-muted-foreground whitespace-nowrap">
                          Skip
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "ats" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="border-b border-border pb-3">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                      {t("landing.sim.atsTitle")}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {t("landing.sim.atsSub")}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 border-b pb-4">
                    <div className="relative h-24 w-24 shrink-0">
                      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                        <defs>
                          <linearGradient id="sim-ats-grad" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#ec7018" />
                            <stop offset="100%" stopColor="#f59e0b" />
                          </linearGradient>
                        </defs>
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          className="fill-none stroke-border"
                          strokeWidth="8"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          stroke="url(#sim-ats-grad)"
                          strokeWidth="8"
                          strokeLinecap="round"
                          fill="none"
                          strokeDasharray={263.89}
                          strokeDashoffset={31.66}
                          className="transition-all duration-1000"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xl font-extrabold text-foreground">88%</span>
                        <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Match
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 space-y-3">
                      <div>
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Matched keywords
                          <span className="flex h-4 min-w-[18px] items-center justify-center rounded-full bg-amber-600 px-1.5 text-[10px] font-bold text-white shadow-xs">
                            14
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            "Agile / Scrum",
                            "Projektmanagement",
                            "DIN 5008",
                            "TypeScript",
                            "React.js",
                            "Deutsch C1",
                          ].map((k) => (
                            <span
                              key={k}
                              className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                            >
                              {k}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-destructive">
                          <AlertCircle className="h-3.5 w-3.5" /> Missing keywords
                          <span className="flex h-4 min-w-[18px] items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-bold text-white shadow-xs">
                            2
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {["Budgetverantwortung", "Jira Enterprise"].map((k) => (
                            <span
                              key={k}
                              className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive"
                            >
                              {k}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground/80">
                      <BookOpen className="h-3.5 w-3.5 text-primary" /> Recommended Courses to
                      Bridge Skill Gaps
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-foreground">
                            Budgetverantwortung
                          </span>
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                            Financial Planning
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-foreground/70 hover:text-primary">
                            Coursera <ExternalLink className="h-2.5 w-2.5" />
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-foreground/70 hover:text-primary">
                            LinkedIn Learning <ExternalLink className="h-2.5 w-2.5" />
                          </span>
                        </div>
                      </div>

                      <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="text-xs font-semibold text-foreground">
                            Jira Enterprise Management
                          </span>
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                            Agile Certification
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-foreground/70 hover:text-primary">
                            Atlassian University <ExternalLink className="h-2.5 w-2.5" />
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] text-foreground/70 hover:text-primary">
                            Udemy <ExternalLink className="h-2.5 w-2.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "translate" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        English ↔ German CV & Lebenslauf Translator
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Adapts resume accomplishments into authentic German industry terms
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      DIN Standard
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
                    <div className="rounded-xl border bg-card p-4 shadow-soft">
                      <div className="mb-2 flex items-center justify-between border-b pb-2 text-xs font-semibold text-muted-foreground">
                        <span>Master English Resume</span>
                        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px]">
                          Original
                        </span>
                      </div>
                      <div className="space-y-2 text-xs text-muted-foreground leading-relaxed font-mono bg-muted/30 p-3 rounded-lg">
                        <p className="font-semibold text-foreground font-sans">
                          Professional Summary:
                        </p>
                        <p>
                          "Led cross-functional software engineering team delivering cloud
                          microservices for enterprise clients. Reduced deployment latency by 35%."
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 shadow-card">
                      <div className="mb-2 flex items-center justify-between border-b border-primary/20 pb-2 text-xs font-semibold text-primary">
                        <span>Deutscher Lebenslauf (DIN 5008)</span>
                        <span className="rounded bg-primary text-primary-foreground px-1.5 py-0.5 text-[10px]">
                          AI Adapted
                        </span>
                      </div>
                      <div className="space-y-2 text-xs text-foreground leading-relaxed font-mono bg-card p-3 rounded-lg border border-primary/20 shadow-xs">
                        <p className="font-semibold text-primary font-sans">
                          Beruflicher Werdegang:
                        </p>
                        <p>
                          "Leitung eines teambewerübergreifenden Softwareentwicklungsteams zur
                          Bereitstellung von Cloud-Mikrodiensten für Unternehmenskunden. Reduzierung
                          der Bereitstellungslatenz um 35 %."
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "salary" && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        Real-Time Position Salary Insights
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Official German Entgeltatlas labor market benchmarks and signals
                      </p>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      Market Signals
                    </span>
                  </div>

                  <div className="rounded-xl border bg-card p-5 shadow-card space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                      <div>
                        <span className="text-xs font-medium text-muted-foreground">
                          Estimated Gross Annual Salary Range
                        </span>
                        <div className="flex items-baseline gap-2 mt-1">
                          <span className="text-3xl md:text-4xl font-black text-foreground tracking-tight">
                            €65,000 – €78,000
                          </span>
                          <span className="text-xs font-semibold text-muted-foreground">
                            / year gross
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="rounded-xl bg-secondary px-4 py-2 text-center">
                          <span className="block text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                            Monthly Median
                          </span>
                          <span className="text-base font-extrabold text-foreground">
                            €5,850 / mo
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                      <div className="rounded-lg border bg-muted/30 p-2.5">
                        <span className="text-muted-foreground block text-[11px]">
                          Location Factor
                        </span>
                        <span className="font-semibold text-foreground">
                          Berlin / Munich (+12%)
                        </span>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-2.5">
                        <span className="text-muted-foreground block text-[11px]">
                          Experience Level
                        </span>
                        <span className="font-semibold text-foreground">Mid-Senior (3-5 yrs)</span>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-2.5">
                        <span className="text-muted-foreground block text-[11px]">
                          Source Confidence
                        </span>
                        <span className="font-semibold text-emerald-600">
                          High (Entgeltatlas BA)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Showcase Grid */}
      <section id="features" className="border-t bg-muted/30 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="text-center">
            <h2 className="text-xs font-bold uppercase tracking-widest text-primary">
              {t("landing.feat.badge")}
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              {t("landing.feat.title")}
            </p>
            <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground">
              {t("landing.feat.sub")}
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            <Card className="p-6 transition-all hover:shadow-md">
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold">{t("landing.feat.f1title")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("landing.feat.f1desc")}</p>
            </Card>

            <Card className="p-6 transition-all hover:shadow-md">
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold">{t("landing.feat.f2title")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("landing.feat.f2desc")}</p>
            </Card>

            <Card className="p-6 transition-all hover:shadow-md">
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <Languages className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold">{t("landing.feat.f3title")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("landing.feat.f3desc")}</p>
            </Card>

            <Card className="p-6 transition-all hover:shadow-md">
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold">{t("landing.feat.f4title")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("landing.feat.f4desc")}</p>
            </Card>

            <Card className="p-6 transition-all hover:shadow-md">
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <LayoutDashboard className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold">{t("landing.feat.f5title")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("landing.feat.f5desc")}</p>
            </Card>

            <Card className="p-6 transition-all hover:shadow-md">
              <div className="mb-4 inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold">{t("landing.feat.f6title")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t("landing.feat.f6desc")}</p>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section id="how-it-works" className="py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="text-center">
            <h2 className="text-xs font-bold uppercase tracking-widest text-primary">
              {t("landing.hiw.badge")}
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              {t("landing.hiw.title")}
            </p>
            <p className="mt-3 text-muted-foreground">{t("landing.hiw.sub")}</p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 md:grid-cols-3">
            {/* Step 1 */}
            <div className="relative rounded-2xl border bg-card p-8 shadow-sm">
              <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-lg font-black text-primary-foreground">
                1
              </div>
              <h3 className="text-xl font-bold">{t("landing.hiw.step1title")}</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                {t("landing.hiw.step1desc")}
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative rounded-2xl border bg-card p-8 shadow-sm">
              <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-lg font-black text-primary-foreground">
                2
              </div>
              <h3 className="text-xl font-bold">{t("landing.hiw.step2title")}</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                {t("landing.hiw.step2desc")}
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative rounded-2xl border bg-card p-8 shadow-sm">
              <div className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-lg font-black text-primary-foreground">
                3
              </div>
              <h3 className="text-xl font-bold">{t("landing.hiw.step3title")}</h3>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                {t("landing.hiw.step3desc")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Community Spotlight Section */}
      <section
        id="community"
        className="border-t bg-gradient-to-br from-primary/10 via-background to-amber-500/10 py-20 md:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <Badge className="mb-4 bg-primary/20 text-primary hover:bg-primary/30">
                {t("landing.comm.badge")}
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                {t("landing.comm.title")}
              </h2>
              <p className="mt-4 text-base text-muted-foreground leading-relaxed">
                {t("landing.comm.sub")}
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-primary/10 p-2 text-primary">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">{t("landing.comm.p1title")}</h4>
                    <p className="text-xs text-muted-foreground">{t("landing.comm.p1desc")}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-primary/10 p-2 text-primary">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">{t("landing.comm.p2title")}</h4>
                    <p className="text-xs text-muted-foreground">{t("landing.comm.p2desc")}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link to="/community">
                  <Button
                    size="lg"
                    className="gap-2 bg-primary text-primary-foreground hover:bg-primary-hover"
                  >
                    {t("landing.comm.cta")}
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border bg-card p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  {t("landing.comm.active")}
                </span>
                <span className="text-xs text-primary font-medium">
                  {t("landing.comm.trending")}
                </span>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    Tips for Munich Tech Interviews
                  </span>
                  <span>2 hours ago</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  "Shared my experiences interviewing with 3 mid-sized startups in Bavaria as an
                  English speaker..."
                </p>
                <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
                  <span>💬 14 replies</span>
                  <span>👍 28 helpful</span>
                </div>
              </div>

              <div className="rounded-lg border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    Referral for Junior Data Role in Berlin
                  </span>
                  <span>5 hours ago</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  "Our team at FinTech HQ is looking for a junior analyst. Happy to refer community
                  members!"
                </p>
                <div className="mt-3 flex items-center gap-4 text-[11px] text-muted-foreground">
                  <span>💬 9 replies</span>
                  <span>🤝 Referral open</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Success Stories & User Feedback Section */}
      <section id="success-stories" className="border-t bg-muted/20 py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="text-center">
            <h2 className="text-xs font-bold uppercase tracking-widest text-primary">
              {t("landing.succ.badge")}
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              {t("landing.succ.title")}
            </p>
            <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground">
              {t("landing.succ.sub")}
            </p>
          </div>

          <div className="mx-auto mt-14 flex max-w-3xl flex-col gap-8">
            <Card className="flex flex-col justify-between p-8 transition-all hover:shadow-xl border-primary/20 bg-card/90 backdrop-blur">
              <div className="relative">
                <span className="absolute -top-3 -left-2 text-4xl font-serif text-primary/30 select-none">
                  “
                </span>
                <p className="relative z-10 text-base md:text-lg leading-relaxed text-foreground/90 italic font-medium text-justify [text-align-last:left] pt-2">
                  {t("landing.succ.q1")}
                </p>
              </div>
              <div className="mt-8 border-t border-border/60 pt-4">
                <h4 className="text-sm font-bold tracking-wide text-foreground">Mohammad Rahman</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Machine Learning Engineer</p>
              </div>
            </Card>

            <Card className="flex flex-col justify-between p-8 transition-all hover:shadow-xl border-primary/20 bg-card/90 backdrop-blur">
              <div className="relative">
                <span className="absolute -top-3 -left-2 text-4xl font-serif text-primary/30 select-none">
                  “
                </span>
                <p className="relative z-10 text-base md:text-lg leading-relaxed text-foreground/90 italic font-medium text-justify [text-align-last:left] pt-2">
                  {t("landing.succ.q2")}
                </p>
              </div>
              <div className="mt-8 border-t border-border/60 pt-4">
                <h4 className="text-sm font-bold tracking-wide text-foreground">Elena Rostova</h4>
                <p className="text-xs text-muted-foreground mt-0.5">Marketing & SEO Specialist</p>
              </div>
            </Card>
          </div>

          {/* Inspiring Success Stories Gallery */}
          <div className="mt-20 border-t pt-16">
            <div className="text-center mb-12">
              <h3 className="text-2xl font-bold tracking-tight md:text-3xl text-foreground">
                {t("landing.succ.galleryTitle")}
              </h3>
              <p className="mx-auto mt-3 max-w-2xl text-base text-muted-foreground leading-relaxed">
                {t("landing.succ.gallerySub")}
              </p>
              <p className="mx-auto mt-2 text-sm italic text-muted-foreground/85">
                * {t("landing.succ.galleryDisclaimer")}
              </p>

              {/* Brand Logos Cloud */}
              <div className="mt-10 flex flex-col items-center justify-center gap-5">
                <span className="text-xs md:text-sm font-bold uppercase tracking-wider text-muted-foreground/75">
                  {t("landing.succ.galleryLogosHeader")}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-x-12 md:gap-x-16 gap-y-6 opacity-75 hover:opacity-100 transition-opacity duration-300">
                  {/* BMW */}
                  <div
                    className="flex h-14 items-center justify-center grayscale hover:grayscale-0 transition-all duration-300"
                    title="BMW"
                  >
                    <img src={bmwLogo} alt="BMW Logo" className="h-14 w-auto object-contain" />
                  </div>

                  {/* PricewaterhouseCoopers (PwC) */}
                  <div
                    className="flex h-14 items-center justify-center grayscale hover:grayscale-0 transition-all duration-300"
                    title="PwC"
                  >
                    <img src={pwcLogo} alt="PwC Logo" className="h-12 w-auto object-contain" />
                  </div>

                  {/* MediaMarkt */}
                  <div
                    className="flex h-14 items-center justify-center grayscale hover:grayscale-0 transition-all duration-300"
                    title="MediaMarkt"
                  >
                    <img
                      src={mediaMarktLogo}
                      alt="MediaMarkt Logo"
                      className="h-10 w-auto object-contain"
                    />
                  </div>

                  {/* CHECK24 */}
                  <div
                    className="flex h-14 items-center justify-center grayscale hover:grayscale-0 transition-all duration-300"
                    title="CHECK24"
                  >
                    <img
                      src={check24Logo}
                      alt="CHECK24 Logo"
                      className="h-11 w-auto object-contain"
                    />
                  </div>

                  {/* Audi */}
                  <div
                    className="flex h-14 items-center justify-center grayscale hover:grayscale-0 transition-all duration-300"
                    title="Audi"
                  >
                    <img src={audiLogo} alt="Audi Logo" className="h-10 w-auto object-contain" />
                  </div>

                  {/* Netzsch */}
                  <div
                    className="flex h-14 items-center justify-center grayscale hover:grayscale-0 transition-all duration-300"
                    title="Netzsch"
                  >
                    <img
                      src={netzschLogo}
                      alt="Netzsch Logo"
                      className="h-9 w-auto object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {successImages.map((image, index) => (
                <div
                  key={index}
                  onClick={() => setLightboxIndex(index)}
                  className="group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
                >
                  <img
                    src={image.src}
                    alt={image.alt}
                    className="h-full w-full object-cover object-top transition-all duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 flex items-center justify-center">
                    <div className="rounded-full bg-primary p-2 text-primary-foreground shadow-md transition-transform duration-300 translate-y-4 group-hover:translate-y-0">
                      <ZoomIn className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Section */}
      <section id="faq" className="py-20 md:py-28">
        <div className="mx-auto max-w-4xl px-4 md:px-8">
          <div className="text-center">
            <h2 className="text-xs font-bold uppercase tracking-widest text-primary">
              {t("landing.faq.badge")}
            </h2>
            <p className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              {t("landing.faq.title")}
            </p>
            <p className="mt-3 text-muted-foreground">{t("landing.faq.sub")}</p>
          </div>

          <div className="mt-12">
            <Accordion type="single" collapsible className="w-full space-y-3">
              <AccordionItem value="item-1" className="rounded-xl border px-4">
                <AccordionTrigger className="text-base font-semibold">
                  {t("landing.faq.q1")}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {t("landing.faq.a1")}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-2" className="rounded-xl border px-4">
                <AccordionTrigger className="text-base font-semibold">
                  {t("landing.faq.q2")}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {t("landing.faq.a2")}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-3" className="rounded-xl border px-4">
                <AccordionTrigger className="text-base font-semibold">
                  {t("landing.faq.q3")}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {t("landing.faq.a3")}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-4" className="rounded-xl border px-4">
                <AccordionTrigger className="text-base font-semibold">
                  {t("landing.faq.q4")}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {t("landing.faq.a4")}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-5" className="rounded-xl border px-4">
                <AccordionTrigger className="text-base font-semibold">
                  {t("landing.faq.q5")}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {t("landing.faq.a5")}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="item-6" className="rounded-xl border px-4">
                <AccordionTrigger className="text-base font-semibold">
                  {t("landing.faq.q6")}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground leading-relaxed">
                  {t("landing.faq.a6")}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </section>

      {/* Final Call to Action Banner */}
      <section className="border-t bg-card py-16 md:py-24">
        <div className="mx-auto max-w-5xl px-4 text-center md:px-8">
          <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
            {t("landing.cta.title")}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">{t("landing.cta.sub")}</p>
          <div className="mt-8 flex justify-center gap-4">
            <Link to="/auth">
              <Button
                size="lg"
                className="gap-2 bg-primary px-8 text-primary-foreground hover:bg-primary-hover shadow-lg shadow-primary/20"
              >
                {t("landing.cta.button")}
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-background">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground md:flex-row md:px-8">
          <div className="flex items-center gap-3">
            <Logo className="h-5 w-auto" />
            <span>
              © {new Date().getFullYear()} Franke Personal. {t("landing.footer.rights")}
            </span>
          </div>
          <div className="flex flex-wrap gap-6 items-center">
            <a
              href="https://www.linkedin.com/company/frankeapply/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground flex items-center gap-1.5"
            >
              <Linkedin className="h-4 w-4" />
              <span>LinkedIn</span>
            </a>
            <Link to="/community" className="hover:text-foreground">
              {t("landing.nav.community")}
            </Link>
            <Link to="/pricing" className="hover:text-foreground">
              {t("landing.nav.pricing")}
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              {t("landing.footer.privacy")}
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              {t("landing.footer.terms")}
            </Link>
            <Link to="/impressum" className="hover:text-foreground">
              {t("landing.footer.impressum")}
            </Link>
          </div>
        </div>
      </footer>

      {/* Lightbox Modal */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md transition-all animate-in fade-in duration-200"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Close button */}
          <button
            onClick={() => setLightboxIndex(null)}
            className="absolute top-6 right-6 z-[110] rounded-full bg-white/10 p-2.5 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            aria-label="Close lightbox"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Prev button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((prev) =>
                prev !== null ? (prev - 1 + successImages.length) % successImages.length : null,
              );
            }}
            className="absolute left-4 md:left-8 z-[110] rounded-full bg-white/10 p-3 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            aria-label="Previous image"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          {/* Image Container */}
          <div
            className="relative max-h-[85vh] max-w-[90vw] overflow-hidden rounded-xl border border-white/10 bg-zinc-950/80 shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={successImages[lightboxIndex].src}
              alt={successImages[lightboxIndex].alt}
              className="max-h-[80vh] max-w-full object-contain"
            />
            <div className="bg-zinc-950/90 px-6 py-3 text-center border-t border-white/5">
              <p className="text-sm font-semibold text-white">
                {t("landing.succ.galleryTitle")} — {lightboxIndex + 1} / {successImages.length}
              </p>
            </div>
          </div>

          {/* Next button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((prev) =>
                prev !== null ? (prev + 1) % successImages.length : null,
              );
            }}
            className="absolute right-4 md:right-8 z-[110] rounded-full bg-white/10 p-3 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
            aria-label="Next image"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                          INTERNAL DASHBOARD PAGE                           */
/* -------------------------------------------------------------------------- */

function DashboardPage({ defaultTab }: { defaultTab: "tracker" | "alerts" }) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">
        <Tabs
          value={defaultTab}
          onValueChange={(val) => navigate({ to: "/", search: { tab: val as any } })}
          className="w-full"
        >
          <div className="mb-8 space-y-6">
            <div className="border-b border-border/40 pb-5">
              <h1 className="text-2xl font-black tracking-tight text-foreground md:text-3xl transition-all duration-300">
                {defaultTab === "tracker" ? t("kanban.title") : "Job Alerts"}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground transition-all duration-300">
                {defaultTab === "tracker"
                  ? t("kanban.subtitle")
                  : "Track matched recommendations scanned from official and partner job listings."}
              </p>
            </div>

            <TabsList className="w-full h-auto flex items-center justify-start gap-8 bg-transparent rounded-none border-b border-border/50 p-0 text-muted-foreground pb-0 shadow-none">
              <TabsTrigger
                value="tracker"
                className="relative pb-3 pt-2 px-1 text-sm font-bold text-muted-foreground bg-transparent rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none hover:text-foreground cursor-pointer transition-all flex items-center gap-2"
              >
                <Trello className="h-4.5 w-4.5 text-primary" />
                Application Board
              </TabsTrigger>
              <TabsTrigger
                value="alerts"
                className="relative pb-3 pt-2 px-1 text-sm font-bold text-muted-foreground bg-transparent rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none hover:text-foreground cursor-pointer transition-all flex items-center gap-2"
              >
                <Radar className="h-4.5 w-4.5 text-primary" />
                Job Alerts
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="tracker" className="space-y-6 focus-visible:outline-none">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder={t("kanban.search")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 md:w-72 bg-background/50 focus:bg-background transition-all"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  data-tour="find-job-btn"
                  onClick={() => setSearchOpen(true)}
                  variant="outline"
                  className="gap-1.5 border-primary/40 text-primary hover:bg-primary/5"
                >
                  <Globe className="h-4 w-4" />
                  {t("kanban.findJob")}
                </Button>
                <Button
                  data-tour="add-job-btn"
                  onClick={() => setOpen(true)}
                  className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  {t("kanban.add")}
                </Button>
              </div>
            </div>

            <KanbanBoard search={search} />
          </TabsContent>

          <TabsContent value="alerts" className="focus-visible:outline-none">
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <JobAlertPreferences />
              </div>
              <div className="lg:col-span-2">
                <JobAlertsFeed />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <AddJobDialog open={open} onOpenChange={setOpen} />
      <JobSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </AppShell>
  );
}
