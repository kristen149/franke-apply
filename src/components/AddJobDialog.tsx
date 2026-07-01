import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Wand2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { extractJobFromUrl } from "@/lib/jobExtract.functions";
import { toast } from "sonner";

export function AddJobDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { t } = useI18n();
  const { addJob } = useJobs();
  const runExtract = useServerFn(extractJobFromUrl);
  const [form, setForm] = useState({
    company: "",
    title: "",
    url: "",
    description: "",
    recruiterName: "",
    recruiterEmail: "",
    recruiterPhone: "",
  });
  const [fetching, setFetching] = useState(false);

  const reset = () =>
    setForm({
      company: "",
      title: "",
      url: "",
      description: "",
      recruiterName: "",
      recruiterEmail: "",
      recruiterPhone: "",
    });

  const submit = () => {
    if (!form.title.trim()) return;
    try {
      addJob({
        company: form.company,
        title: form.title,
        url: form.url,
        description: form.description,
        status: "Wishlist",
        interviewerName: form.recruiterName || undefined,
        interviewerEmail: form.recruiterEmail || undefined,
        interviewerPhone: form.recruiterPhone || undefined,
      });
      toast.success(t("common.added"));
      reset();
      onOpenChange(false);
    } catch (err) {
      toast.error("Could not add job: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleFetch = async () => {
    const url = form.url.trim();
    if (!url) {
      toast.error(t("addjob.urlRequired"));
      return;
    }
    setFetching(true);
    try {
      const result = await runExtract({ data: { url } });
      setForm((f) => ({
        url,
        company: result.company || f.company,
        title: result.title || f.title,
        description: result.description || f.description,
        recruiterName: result.recruiterName || f.recruiterName,
        recruiterEmail: result.recruiterEmail || f.recruiterEmail,
        recruiterPhone: result.recruiterPhone || f.recruiterPhone,
      }));
      toast.success(t("addjob.fetched"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      toast.error(t("addjob.fetchFailed") + (msg ? ` (${msg.slice(0, 80)})` : ""));
    } finally {
      setFetching(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("addjob.title")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-xl border bg-primary-soft/40 p-3">
            <Label className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t("addjob.fromUrlTitle")}
            </Label>
            <p className="mt-1 text-xs text-muted-foreground">{t("addjob.fromUrlHelp")}</p>
            <div className="mt-2 flex gap-2">
              <Input
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://www.xing.com/jobs/…"
                disabled={fetching}
              />
              <Button
                type="button"
                onClick={handleFetch}
                disabled={fetching || !form.url.trim()}
                className="shrink-0 gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover"
              >
                {fetching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="h-4 w-4" />
                )}
                {t("addjob.fetch")}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("addjob.company")}</Label>
              <Input
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                placeholder="SAP"
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("addjob.jobTitle")}</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Frontend Engineer"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("addjob.description")}</Label>
            <Textarea
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Paste the job description…"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            {t("addjob.cancel")}
          </Button>
          <Button
            type="button"
            className="bg-primary text-primary-foreground hover:bg-primary-hover"
            onClick={submit}
            disabled={!form.title.trim()}
          >
            {t("addjob.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
