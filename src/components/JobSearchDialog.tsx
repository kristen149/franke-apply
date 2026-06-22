import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles, ExternalLink, Plus, Check, X, Linkedin, Building2, Globe } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { useJobs } from "@/lib/jobs";
import { searchJobs, type SuggestedJob } from "@/lib/jobSearch.functions";
import { toast } from "sonner";

type SourceKey = "linkedin" | "stepstone" | "company";

const SOURCE_META: Record<SourceKey, { label: string; Icon: typeof Linkedin }> = {
  linkedin: { label: "LinkedIn", Icon: Linkedin },
  stepstone: { label: "StepStone", Icon: Building2 },
  company: { label: "Company sites", Icon: Globe },
};

export function JobSearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const runSearch = useServerFn(searchJobs);
  const { addJob } = useJobs();
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [sources, setSources] = useState<Record<SourceKey, boolean>>({ linkedin: true, stepstone: true, company: true });
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SuggestedJob[] | null>(null);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const reset = () => {
    setResults(null);
    setAccepted(new Set());
    setDismissed(new Set());
  };

  const handleSearch = async () => {
    if (role.trim().length < 2) {
      toast.error("Please enter a job title to search for.");
      return;
    }
    const chosen = (Object.keys(sources) as SourceKey[]).filter((k) => sources[k]);
    if (chosen.length === 0) {
      toast.error("Pick at least one source.");
      return;
    }
    setLoading(true);
    reset();
    try {
      const res = await runSearch({ data: { role, location, sources: chosen } });
      setResults(res.suggestions);
      if (res.suggestions.length === 0) toast.info("No matches found — try a broader title.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Search failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = (job: SuggestedJob) => {
    addJob({
      company: job.company,
      title: job.title,
      url: job.url,
      description: job.description,
      status: "Wishlist",
    });
    setAccepted((prev) => new Set(prev).add(job.url));
    toast.success(`Added ${job.title} to Wishlist`);
  };

  const handleDismiss = (job: SuggestedJob) => {
    setDismissed((prev) => new Set(prev).add(job.url));
  };

  const handleAddAll = () => {
    if (!results) return;
    const toAdd = results.filter((r) => !accepted.has(r.url) && !dismissed.has(r.url));
    toAdd.forEach(handleAccept);
  };

  const close = (v: boolean) => {
    if (!v) {
      setRole("");
      setLocation("");
      reset();
    }
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-3xl gap-0 p-0">
        <DialogHeader className="border-b border-border px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="h-5 w-5 text-primary" />
            Find jobs with AI
          </DialogTitle>
          <DialogDescription>
            We&apos;ll scan LinkedIn, StepStone, and company career pages and bring back matching roles for you to review.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div className="space-y-1.5">
              <Label htmlFor="js-role">Position you want to apply for</Label>
              <Input
                id="js-role"
                placeholder="e.g. Senior Product Designer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-loc">Location (optional)</Label>
              <Input
                id="js-loc"
                placeholder="Berlin, Munich…"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Sources</span>
            {(Object.keys(SOURCE_META) as SourceKey[]).map((key) => {
              const { label, Icon } = SOURCE_META[key];
              return (
                <label key={key} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={sources[key]}
                    onCheckedChange={(v) => setSources((s) => ({ ...s, [key]: !!v }))}
                  />
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  {label}
                </label>
              );
            })}
            <Button onClick={handleSearch} disabled={loading} className="ml-auto gap-1.5">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? "Searching…" : "Search"}
            </Button>
          </div>
        </div>

        {results !== null && (
          <div className="border-t border-border bg-muted/30">
            <div className="flex items-center justify-between px-6 py-3">
              <p className="text-sm font-medium text-foreground">
                {results.length} suggestion{results.length === 1 ? "" : "s"}
                {results.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    {accepted.size} added · {dismissed.size} dismissed
                  </span>
                )}
              </p>
              {results.length > 0 && (
                <Button variant="ghost" size="sm" onClick={handleAddAll}>
                  Add all remaining
                </Button>
              )}
            </div>
            <ScrollArea className="h-[360px] px-6 pb-6">
              <div className="space-y-3">
                {results.map((job) => {
                  const isAccepted = accepted.has(job.url);
                  const isDismissed = dismissed.has(job.url);
                  const SourceIcon = SOURCE_META[job.source].Icon;
                  return (
                    <div
                      key={job.url}
                      className={`rounded-lg border bg-card p-4 transition-opacity ${
                        isDismissed ? "opacity-40" : ""
                      } ${isAccepted ? "border-primary/40 bg-primary/5" : "border-border"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <SourceIcon className="h-3 w-3" />
                              {SOURCE_META[job.source].label}
                            </Badge>
                            <span className="truncate text-sm font-medium text-muted-foreground">{job.company}</span>
                          </div>
                          <h4 className="mt-1 truncate text-base font-semibold text-foreground">{job.title}</h4>
                          {job.description && (
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{job.description}</p>
                          )}
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            View posting <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <Button
                            size="sm"
                            variant={isAccepted ? "secondary" : "default"}
                            onClick={() => handleAccept(job)}
                            disabled={isAccepted}
                            className="gap-1"
                          >
                            {isAccepted ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            {isAccepted ? "Added" : "Add"}
                          </Button>
                          {!isAccepted && (
                            <Button size="sm" variant="ghost" onClick={() => handleDismiss(job)} className="gap-1 text-muted-foreground">
                              <X className="h-3.5 w-3.5" />
                              Skip
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {results.length === 0 && (
                  <p className="py-12 text-center text-sm text-muted-foreground">
                    No results. Try a different title or remove the location filter.
                  </p>
                )}
              </div>
            </ScrollArea>
          </div>
        )}

        <DialogFooter className="border-t border-border px-6 py-4">
          <Button variant="ghost" onClick={() => close(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
