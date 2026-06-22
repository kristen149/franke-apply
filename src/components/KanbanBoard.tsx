import { useState, type DragEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Sparkles, Building2, MoreVertical } from "lucide-react";
import { type Job, type JobStatus, useJobs } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";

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

  const onDrop = (e: DragEvent, status: JobStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain");
    if (id) updateJob(id, { status });
    setDragOver(null);
  };

  const filtered = jobs.filter(
    (j) =>
      !search ||
      j.company.toLowerCase().includes(search.toLowerCase()) ||
      j.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
      {COLUMNS.map((col) => {
        const items = filtered.filter((j) => j.status === col.key);
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(col.key);
            }}
            onDragLeave={() => setDragOver(null)}
            onDrop={(e) => onDrop(e, col.key)}
            className={`rounded-2xl border bg-card p-3 transition-colors ${
              dragOver === col.key ? "border-primary bg-primary-soft/40" : ""
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold text-foreground">{t(col.label as never)}</h3>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {items.length}
              </span>
            </div>
            <div className="space-y-2.5 min-h-32">
              {items.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  onOpen={() => navigate({ to: "/workstation", search: { jobId: job.id } as never })}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function JobCard({ job, onOpen }: { job: Job; onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <div
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", job.id)}
      className="group cursor-grab rounded-xl border bg-card p-3.5 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Building2 className="h-3 w-3" />
            {job.company}
          </div>
          <div className="mt-1 line-clamp-2 text-sm font-semibold text-foreground">{job.title}</div>
        </div>
        <button className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-secondary">
          <MoreVertical className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="inline-flex items-center rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
          {t("kanban.ats")} · {job.atsScore}%
        </span>
        <button
          onClick={onOpen}
          title={t("kanban.openWorkstation")}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary-soft hover:text-primary"
        >
          <Sparkles className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
