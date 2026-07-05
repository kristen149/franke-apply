import { useState } from "react";
import {
  X,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  Sparkles,
  Search,
  Target,
  FileText,
  CheckCircle2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type StepDef = {
  icon: React.ElementType;
  accent: string;
  accentLight: string;
  title: string;
  description: string;
  points: string[];
};

const STEPS: StepDef[] = [
  {
    icon: Sparkles,
    accent: "#E8650F",
    accentLight: "#FFF4EC",
    title: "Welcome to Franke Apply",
    description:
      "Your AI-powered hub for smarter job applications. Track every opportunity, craft better documents, and land more interviews.",
    points: [
      "Track all your applications on one visual board",
      "Score how well your CV fits any job description",
      "Generate tailored cover letters in seconds",
    ],
  },
  {
    icon: LayoutGrid,
    accent: "#3B82F6",
    accentLight: "#EFF6FF",
    title: "Your Application Board",
    description:
      "Every job you're pursuing lives on a Kanban board, accessible from the navigation bar. Move cards between columns as your application progresses.",
    points: [
      "5 columns: Wishlist · Applied · Interviewing · Offers · Rejected",
      "Click any card to view its full details, links, and notes",
      "Interview dates and ATS scores shown at a glance",
    ],
  },
  {
    icon: Search,
    accent: "#10B981",
    accentLight: "#ECFDF5",
    title: "Add & Find Jobs",
    description:
      "Add jobs manually, paste a posting URL to auto-fill details, or search live job boards by role and location.",
    points: [
      "Paste a URL and the title, company, and description auto-fill",
      "AI Job Finder searches live postings across Germany",
      "Hiring manager contact extracted automatically when available",
    ],
  },
  {
    icon: Target,
    accent: "#F59E0B",
    accentLight: "#FFFBEB",
    title: "ATS Match Score",
    description:
      "Upload your CV and compare it against a job description. See your match score, aligned keywords, and skill gaps instantly.",
    points: [
      "0–100 score shows keyword alignment with the job",
      "Missing keywords reveal exactly what to strengthen",
      "Course recommendations for each identified skill gap",
    ],
  },
  {
    icon: FileText,
    accent: "#8B5CF6",
    accentLight: "#F5F3FF",
    title: "AI Cover Letter & CV Tools",
    description:
      "Generate a tailored cover letter or translate your CV between English and German, all from the AI Workstation.",
    points: [
      "3 cover letter styles: DIN formal, Modern, ATS-Match",
      "CV Translator adapts to local conventions, not just words",
      "Download as a formatted PDF (Premium feature)",
    ],
  },
  {
    icon: Users,
    accent: "#0EA5E9",
    accentLight: "#F0F9FF",
    title: "Community & Threads",
    description:
      "A forum built for job seekers. Ask questions, share experiences, post job leads, and get feedback on your CV from real people.",
    points: [
      "Create posts, join discussions, and reply in threaded comments",
      "Share a job directly from your board to get input from others",
      "Vote on posts, bookmark threads, and get notified on replies",
    ],
  },
  {
    icon: CheckCircle2,
    accent: "#E8650F",
    accentLight: "#FFF4EC",
    title: "You're all set!",
    description:
      "Start by adding your first job. The board, workstation, and community are ready whenever you are.",
    points: [
      "Dashboard: track every application on your board",
      "AI Workstation: ATS scoring, cover letters, and CV tools",
      "Community: connect and share with other job seekers",
    ],
  },
];

export function OnboardingModal({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [fading, setFading] = useState(false);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const go = (next: number) => {
    if (fading || next < 0 || next >= STEPS.length) return;
    setFading(true);
    setTimeout(() => {
      setStep(next);
      setFading(false);
    }, 160);
  };

  const Icon = current.icon;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm">
      <div
        className="flex min-h-full items-center justify-center p-3 sm:p-4"
        onClick={onDone}
      >
        {/* Card */}
        <div
          className="relative my-auto flex w-full max-w-md md:max-w-lg flex-col gap-4 sm:gap-6 rounded-2xl bg-white p-5 sm:p-8 md:p-10 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
          style={{ borderTop: `3px solid ${current.accent}` }}
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest"
              style={{ color: current.accent }}
            >
              Step {step + 1} of {STEPS.length}
            </span>
            <button
              onClick={onDone}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
              aria-label="Close onboarding"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Content fades between steps */}
          <div
            className="flex flex-col gap-4 sm:gap-5"
            style={{
              opacity: fading ? 0 : 1,
              transform: fading ? "translateY(6px)" : "translateY(0)",
              transition: "opacity 0.16s ease, transform 0.16s ease",
            }}
          >
            {/* Icon badge */}
            <div
              className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl"
              style={{ background: current.accentLight }}
            >
              <Icon className="h-7 w-7 sm:h-8 sm:w-8" style={{ color: current.accent }} />
            </div>

            {/* Title + description */}
            <div className="flex flex-col gap-1.5 sm:gap-2">
              <h2 className="text-lg sm:text-xl font-semibold leading-snug text-gray-900">{current.title}</h2>
              <p className="text-xs sm:text-sm leading-relaxed text-gray-500">{current.description}</p>
            </div>

            {/* Bullet points */}
            <ul className="flex flex-col gap-2 sm:gap-2.5">
              {current.points.map((point, i) => (
                <li key={i} className="flex items-start gap-2.5 sm:gap-3">
                  <span
                    className="mt-[4px] sm:mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: current.accent }}
                  />
                  <span className="text-xs sm:text-sm leading-snug text-gray-600">{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-1 sm:pt-2">
            {/* Pill progress indicators */}
            <div className="flex items-center gap-1 sm:gap-1.5">
              {STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => go(i)}
                  aria-label={`Go to step ${i + 1}`}
                  className="h-1 sm:h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1"
                  style={{
                    width: i === step ? "16px" : "5px",
                    background: i <= step ? current.accent : "#E5E7EB",
                  }}
                />
              ))}
            </div>

            {/* Nav buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {step > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg p-0 text-gray-500"
                  onClick={() => go(step - 1)}
                  aria-label="Previous step"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              )}
              <Button
                size="sm"
                className="gap-1 rounded-lg px-3 sm:px-4 h-8 sm:h-9 text-xs sm:text-sm text-white hover:opacity-90 transition-opacity"
                style={{ background: current.accent }}
                onClick={() => (isLast ? onDone() : go(step + 1))}
              >
                {isLast ? "Get started" : "Next"}
                {!isLast && <ChevronRight className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
