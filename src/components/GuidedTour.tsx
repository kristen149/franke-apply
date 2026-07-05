import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { X, ChevronRight, ChevronLeft, MousePointer2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Position = "top" | "bottom" | "left" | "right" | "center";

type TourStep = {
  title: string;
  description: string;
  action?: string;
  target?: string;
  route?: string;
  position?: Position;
  padding?: number;
};

const STEPS: TourStep[] = [
  {
    title: "Welcome to Franke Apply",
    description:
      "Let's walk through the key features together. This takes about 2 minutes. You can skip at any time.",
    position: "center",
  },
  {
    title: "Sidebar Navigation",
    description:
      "Your main navigation lives in the navigation bar on the left. It collapses to icons by default to keep the workspace clean.",
    action: "Hover over the sidebar now to expand it and see all available pages.",
    target: "sidebar",
    route: "/",
    position: "right",
  },
  {
    title: "Your Application Board",
    description:
      "Every job you track lives on this Kanban board, organized into status columns as your applications progress.",
    action: "Try dragging a job card from one column to another to change its status.",
    target: "kanban-board",
    route: "/",
    position: "center",
  },
  {
    title: "Add a New Job",
    description:
      "Add a job manually by entering its details, or paste a job posting URL. Franke Apply auto-fills the company, title, description, and hiring manager contact.",
    action: "Click this button to open the Add Job dialog and try adding your first position.",
    target: "add-job-btn",
    route: "/",
    position: "bottom",
  },
  {
    title: "Find Available Jobs",
    description:
      "Search live job boards across Germany filtered by role and city. Add results straight to your board in one click.",
    action: "Click this to search for open positions near you.",
    target: "find-job-btn",
    route: "/",
    position: "bottom",
  },
  {
    title: "Job Cards",
    description:
      "Each card shows the company, role, ATS match score once analyzed, applied date, and any upcoming interview time.",
    action:
      "Click any job card to open its full details: edit contact info, add interview notes, and more.",
    target: "first-job-card",
    route: "/",
    position: "right",
    padding: 6,
  },
  {
    title: "AI Workstation Shortcut",
    description:
      "Every job card has a direct link to its AI Workstation where you generate cover letters and analyze your CV match.",
    action:
      "Hover over a job card and click the sparkle icon on the bottom right to jump to that job's workstation.",
    target: "card-workstation-btn",
    route: "/",
    position: "right",
    padding: 6,
  },
  {
    title: "AI Workstation",
    description:
      "This is your workspace for a specific job. Upload your CV and the job description is pre-filled from the job card.",
    route: "/workstation",
    position: "center",
  },
  {
    title: "Upload Your CV",
    description:
      "Drop your CV here or click to browse. PDF, TXT, and Markdown are supported up to 6 MB. It's used for both ATS analysis and cover letter generation.",
    action: "Drag and drop your CV file into this zone to get started.",
    target: "resume-dropzone",
    route: "/workstation",
    position: "right",
  },
  {
    title: "Job Description",
    description:
      "Paste the full job description here. If you opened this workstation from a job card, it's already pre-filled.",
    action: "Make sure the job description is filled in before running the ATS analysis.",
    target: "jd-section",
    route: "/workstation",
    position: "center",
  },
  {
    title: "Run ATS Analysis",
    description:
      "Compare your CV against the job description to get a match score, matched keywords, missing skills, and suggested courses to fill the gaps.",
    action: "Click 'Run ATS Analysis'. Results appear below with a score and keyword breakdown.",
    target: "run-ats-btn",
    route: "/workstation",
    position: "center",
  },
  {
    title: "Generate a Cover Letter",
    description:
      "Choose a style (DIN formal, Modern, or ATS-Match) and generate a tailored letter. Refine it with custom instructions and download as a PDF.",
    action: "Pick a style tab at the top right, then click Generate to create your cover letter.",
    target: "generate-cl-btn",
    route: "/workstation",
    position: "top",
  },
  {
    title: "Community Forum",
    description:
      "Ask questions, share job leads, post your CV for review, and connect with other job seekers. Threads support comments, polls, upvotes, and bookmarks.",
    action: "Click Community in the sidebar to explore the forum and introduce yourself.",
    target: "community-nav",
    route: "/",
    position: "right",
  },
  {
    title: "You're ready!",
    description:
      "Start by adding your first real job to the board. The AI Workstation, community, and support are there whenever you need them.",
    position: "center",
  },
];

const getTooltipWidth = () => Math.min(340, window.innerWidth - 24);

function getTooltipStyle(
  rect: DOMRect | null,
  position: Position | undefined,
  padding: number,
): React.CSSProperties {
  const tooltipW = getTooltipWidth();
  if (!rect || position === "center" || !position) {
    return {
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      width: tooltipW,
    };
  }

  const gap = 12;
  const winW = window.innerWidth;
  const winH = window.innerHeight;
  const clampX = (x: number) => Math.max(12, Math.min(x, winW - tooltipW - 12));
  const clampY = (y: number, h = 240) => Math.max(12, Math.min(y, winH - h - 12));
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  // On extra small viewports (width < 640px), position below or above rather than side-by-side
  let actualPosition = position;
  if (winW < 640 && (position === "left" || position === "right")) {
    actualPosition = "bottom";
  }

  switch (actualPosition) {
    case "bottom":
      // If there is not enough space below the element, dynamically flip to top
      if (winH - rect.bottom < 260) {
        return {
          position: "fixed",
          bottom: winH - (rect.top - padding - gap),
          left: clampX(cx - tooltipW / 2),
          width: tooltipW,
        };
      }
      return {
        position: "fixed",
        top: rect.bottom + padding + gap,
        left: clampX(cx - tooltipW / 2),
        width: tooltipW,
      };
    case "top":
      return {
        position: "fixed",
        bottom: winH - (rect.top - padding - gap),
        left: clampX(cx - tooltipW / 2),
        width: tooltipW,
      };
    case "right":
      return {
        position: "fixed",
        top: clampY(cy - 130),
        left: rect.right + padding + gap,
        width: tooltipW,
      };
    case "left":
      return {
        position: "fixed",
        top: clampY(cy - 130),
        right: winW - (rect.left - padding - gap),
        width: tooltipW,
      };
  }
}

export function GuidedTour({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const retryRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;
  const padding = current.padding ?? 10;

  const findAndSet = useCallback((target: string) => {
    let actualTarget = target;
    if (target === "sidebar" && window.innerWidth < 768) {
      actualTarget = "sidebar-trigger";
    }
    const candidates = document.querySelectorAll<HTMLElement>(`[data-tour="${actualTarget}"]`);
    const el = Array.from(candidates).find((c) => c.offsetParent !== null) ?? candidates[0];
    if (!el) return false;

    const container = document.querySelector<HTMLElement>('[data-tour="scroll-container"]');
    if (container) {
      // Unlock → scroll element to center synchronously → relock → read rect
      container.style.overflowY = "auto";
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      container.scrollTop =
        container.scrollTop + eRect.top - cRect.top - cRect.height / 2 + eRect.height / 2;
      container.style.overflowY = "hidden";
    }

    setTargetRect(el.getBoundingClientRect());
    return true;
  }, []);

  useEffect(() => {
    const s = STEPS[step];

    // Navigate first if this step requires a different route
    if (s.route && pathname !== s.route) {
      navigate({ to: s.route as never });
      return;
    }

    // No target — center overlay
    if (!s.target) {
      setTargetRect(null);
      if (retryRef.current) clearInterval(retryRef.current);
      return;
    }

    if (retryRef.current) clearInterval(retryRef.current);

    // Try immediately, then retry until element appears (handles navigation delay)
    if (findAndSet(s.target)) return;
    let attempts = 0;
    retryRef.current = setInterval(() => {
      if (findAndSet(s.target!) || ++attempts > 25) {
        if (retryRef.current) clearInterval(retryRef.current);
      }
    }, 120);

    return () => {
      if (retryRef.current) clearInterval(retryRef.current);
    };
  }, [step, pathname, navigate, findAndSet]);

  // Recalculate on resize
  useEffect(() => {
    const s = STEPS[step];
    if (!s.target) return;
    const onResize = () => findAndSet(s.target!);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [step, findAndSet]);

  // Lock scrolling on the main scrollable container while tour is active
  useEffect(() => {
    const container = document.querySelector<HTMLElement>('[data-tour="scroll-container"]');
    if (container) container.style.overflowY = "hidden";
    return () => {
      if (container) container.style.overflowY = "";
    };
  }, []);

  const go = (next: number) => {
    if (next < 0 || next >= STEPS.length) return;
    setTargetRect(null);
    setStep(next);
  };

  const tooltipStyle = getTooltipStyle(targetRect, current.position, padding);

  return (
    <>
      {/* Spotlight overlay using the box-shadow cutout technique */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-xl"
          style={{
            zIndex: 49,
            top: targetRect.top - padding,
            left: targetRect.left - padding,
            width: targetRect.width + padding * 2,
            height: targetRect.height + padding * 2,
            boxShadow: "0 0 0 9999px rgba(0,0,0,0.68)",
            border: "1.5px solid rgba(255,255,255,0.2)",
            transition:
              "top 0.3s cubic-bezier(0.4,0,0.2,1), left 0.3s cubic-bezier(0.4,0,0.2,1), width 0.3s cubic-bezier(0.4,0,0.2,1), height 0.3s cubic-bezier(0.4,0,0.2,1)",
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0"
          style={{ zIndex: 49, background: "rgba(0,0,0,0.68)" }}
        />
      )}

      {/* Tooltip card */}
      <div
        className="fixed z-50 flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-2xl"
        style={tooltipStyle}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
            {step + 1} / {STEPS.length}
          </span>
          <button
            onClick={onDone}
            aria-label="Skip tour"
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-2.5">
          <h3 className="text-[15px] font-semibold leading-snug text-gray-900">{current.title}</h3>
          <p className="text-sm leading-relaxed text-gray-500">{current.description}</p>
          {current.action && (
            <div className="mt-0.5 flex items-start gap-2.5 rounded-lg bg-orange-50 px-3 py-2.5">
              <MousePointer2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-500" />
              <p className="text-xs leading-relaxed text-orange-700">{current.action}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          {/* Progress pills */}
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => go(i)}
                aria-label={`Go to step ${i + 1}`}
                className="h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none"
                style={{
                  width: i === step ? "16px" : "5px",
                  background: i === step ? "#E8650F" : i < step ? "#FDBA74" : "#E5E7EB",
                }}
              />
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 rounded-lg p-0 text-gray-400 hover:text-gray-600"
                onClick={() => go(step - 1)}
                aria-label="Previous step"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            )}
            <Button
              size="sm"
              className="h-7 gap-1 rounded-lg px-3 text-xs text-white hover:opacity-90 transition-opacity"
              style={{ background: "#E8650F" }}
              onClick={() => (isLast ? onDone() : go(step + 1))}
            >
              {isLast ? "Done" : "Next"}
              {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
