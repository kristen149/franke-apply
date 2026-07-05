import { useRef, useState, type DragEvent, type UIEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Sparkles, Building2, CalendarClock, Send, MoreHorizontal } from "lucide-react";
import { type Job, type JobStatus, useJobs } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";
import { JobDetailDialog } from "./JobDetailDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const COLUMNS: { key: JobStatus; label: keyof typeof labelKeys }[] = [
  { key: "Wishlist", label: "kanban.col.wishlist" },
  { key: "Applied", label: "kanban.col.applied" },
  { key: "Interviewing", label: "kanban.col.interviewing" },
  { key: "Offers", label: "kanban.col.offers" },
  { key: "Rejected", label: "kanban.col.rejected" },
];
const labelKeys = {
  "kanban.col.wishlist": 1,
  "kanban.col.applied": 1,
  "kanban.col.interviewing": 1,
  "kanban.col.offers": 1,
  "kanban.col.rejected": 1,
};

export function KanbanBoard({ search }: { search: string }) {
  const { jobs, updateJob } = useJobs();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [dragOver, setDragOver] = useState<JobStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [mobilePage, setMobilePage] = useState(0);
  const mobileScrollRef = useRef<HTMLDivElement | null>(null);
  const activeJob = activeJobId ? (jobs.find((j) => j.id === activeJobId) ?? null) : null;

  const moveJob = (id: string, status: JobStatus) => {
    const job = jobs.find((j) => j.id === id);
    if (!job || job.status === status) return;
    const patch: Partial<Job> = { status };
    if (status === "Applied" && !job.appliedAt) patch.appliedAt = new Date().toISOString();
    updateJob(id, patch);
  };

  const onDrop = (e: DragEvent, status: JobStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) moveJob(id, status);
    setDragOver(null);
    setDraggingId(null);
  };

  const filtered = jobs.filter(
    (j) =>
      !search ||
      j.company.toLowerCase().includes(search.toLowerCase()) ||
      j.title.toLowerCase().includes(search.toLowerCase()),
  );

  const columns = COLUMNS.map((col) => ({
    ...col,
    items: filtered.filter((j) => j.status === col.key),
  }));

  const scrollToPage = (index: number) => {
    mobileScrollRef.current?.scrollTo({
      left: index * mobileScrollRef.current.clientWidth,
      behavior: "smooth",
    });
  };

  const onMobileScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.clientWidth === 0) return;
    setMobilePage(Math.round(el.scrollLeft / el.clientWidth));
  };

  const renderJobCard = (job: Job) => (
    <JobCard
      key={job.id}
      job={job}
      isDragging={draggingId === job.id}
      onDragStart={() => setDraggingId(job.id)}
      onDragEnd={() => setDraggingId(null)}
      onView={() => setActiveJobId(job.id)}
      onOpenWorkstation={() => navigate({ to: "/workstation", search: { jobId: job.id } as never })}
      onMove={(status) => moveJob(job.id, status)}
    />
  );

  return (
    <>
      {/* Laptop / desktop: all columns side by side, drag cards between them */}
      <div data-tour="kanban-board" className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-5">
        {columns.map((col) => (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              setDragOver(col.key);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOver(null);
            }}
            onDrop={(e) => onDrop(e, col.key)}
            className={`rounded-2xl border bg-card p-3 transition-colors ${
              dragOver === col.key ? "border-primary bg-primary-soft/40" : ""
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-foreground">{t(col.label as never)}</h3>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {col.items.length}
              </span>
            </div>
            <div className="space-y-2.5 min-h-32">{col.items.map(renderJobCard)}</div>
          </div>
        ))}
      </div>

      {/* Mobile: one status per page, swipe left/right between statuses, scroll down within a status */}
      <div data-tour="kanban-board" className="md:hidden">
        <div className="mb-3 flex gap-1.5 overflow-x-auto px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {columns.map((col, i) => (
            <button
              key={col.key}
              onClick={() => scrollToPage(i)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                mobilePage === i
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              {t(col.label as never)} · {col.items.length}
            </button>
          ))}
        </div>
        <div
          ref={mobileScrollRef}
          onScroll={onMobileScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {columns.map((col) => (
            <div key={col.key} className="w-full shrink-0 snap-center px-0.5">
              <div className="space-y-2.5 rounded-2xl border bg-card p-3">
                {col.items.map(renderJobCard)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <JobDetailDialog
        job={activeJob}
        onOpenChange={(v) => {
          if (!v) setActiveJobId(null);
        }}
      />
    </>
  );
}

function JobCard({
  job,
  isDragging,
  onDragStart,
  onDragEnd,
  onView,
  onOpenWorkstation,
  onMove,
}: {
  job: Job;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onView: () => void;
  onOpenWorkstation: () => void;
  onMove: (status: JobStatus) => void;
}) {
  const { t } = useI18n();
  return (
    <div
      data-tour="first-job-card"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={onView}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onView();
        }
      }}
      className={`group cursor-pointer rounded-xl border bg-card p-3.5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        isDragging ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Building2 className="h-3 w-3" />
            {job.company}
          </div>
          <div className="mt-1 line-clamp-2 text-sm font-semibold text-foreground">{job.title}</div>
          {job.description && (
            <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{job.description}</p>
          )}
          {job.appliedAt && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              <Send className="h-3 w-3" /> {formatAppliedDate(job.appliedAt)}
            </div>
          )}
          {job.interviewAt && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
              <CalendarClock className="h-3 w-3" /> {formatKanbanInterview(job.interviewAt)}
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {job.atsScore != null && (
            <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
              {t("kanban.ats")} · {job.atsScore}%
            </span>
          )}
          {job.salaryMin != null && job.salaryMax != null && (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
              €{Math.round(job.salaryMin / 1000)}k–{Math.round(job.salaryMax / 1000)}k
            </span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          <button
            data-tour="card-workstation-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenWorkstation();
            }}
            title={t("kanban.openWorkstation")}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                onClick={(e) => e.stopPropagation()}
                title={t("kanban.moveJob")}
                aria-label={t("kanban.moveJob")}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
              {COLUMNS.filter((c) => c.key !== job.status).map((c) => (
                <DropdownMenuItem key={c.key} onSelect={() => onMove(c.key)}>
                  {t(c.label as never)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}

function formatAppliedDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function formatKanbanInterview(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
