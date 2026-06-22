import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useJobs } from "@/lib/jobs";
import { toast } from "sonner";

export function AddJobDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const { addJob } = useJobs();
  const [form, setForm] = useState({ company: "", title: "", url: "", description: "" });

  const submit = () => {
    if (!form.company || !form.title) return;
    addJob(form);
    toast.success(t("common.added"));
    setForm({ company: "", title: "", url: "", description: "" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("addjob.title")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("addjob.company")}</Label>
              <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="SAP" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("addjob.jobTitle")}</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Frontend Engineer" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>{t("addjob.url")}</Label>
            <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" />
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
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("addjob.cancel")}</Button>
          <Button className="bg-primary text-primary-foreground hover:bg-primary-hover" onClick={submit}>
            {t("addjob.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
