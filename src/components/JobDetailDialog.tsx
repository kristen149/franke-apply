import { Building2, ExternalLink, Sparkles, Trash2, MapPin } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { type Job, useJobs } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

export function JobDetailDialog({ job, onOpenChange }: { job: Job | null; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const { removeJob } = useJobs();
  const navigate = useNavigate();
  const open = !!job;

  if (!job) {
    return <Dialog open={false} onOpenChange={onOpenChange}><DialogContent /></Dialog>;
  }

  const handleDelete = () => {
    removeJob(job.id);
    toast.success(t("jobdetail.deleted"));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 font-medium text-muted-foreground">
              <Building2 className="h-3 w-3" /> {job.company}
            </span>
            <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary">
              {job.status}
            </span>
            <span className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1 font-semibold text-primary">
              {t("kanban.ats")} · {job.atsScore}%
            </span>
          </div>
          <DialogTitle className="mt-2 text-xl">{job.title}</DialogTitle>
          {job.url && (
            <DialogDescription asChild>
              <a
                href={job.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <ExternalLink className="h-3 w-3" /> {t("jobdetail.openSource")}
              </a>
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-5">
          {(job.interviewerName || job.interviewerRole) && (
            <section className="rounded-xl border bg-surface p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("jobdetail.contact")}
              </div>
              <div className="mt-2 text-sm">
                <div className="font-medium">{job.interviewerName}</div>
                {job.interviewerRole && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {job.interviewerRole}
                  </div>
                )}
              </div>
            </section>
          )}

          <section>
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("jobdetail.description")}
            </div>
            <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
              {job.description?.trim() || t("jobdetail.noDescription")}
            </div>
          </section>
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button variant="ghost" onClick={handleDelete} className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-4 w-4" /> {t("jobdetail.delete")}
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              navigate({ to: "/workstation", search: { jobId: job.id } as never });
            }}
            className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
          >
            <Sparkles className="h-4 w-4" /> {t("kanban.openWorkstation")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
