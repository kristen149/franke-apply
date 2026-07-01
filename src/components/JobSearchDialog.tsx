import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2,
  Sparkles,
  ScanSearch,
  ExternalLink,
  Plus,
  Check,
  Landmark,
  Briefcase,
  Globe,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { useJobs } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";
import { searchJobs, type SuggestedJob } from "@/lib/jobSearch.functions";
import { extractJobFromUrl } from "@/lib/jobExtract.functions";
import { toast } from "sonner";

type SourceKey = "ba" | "arbeitnow" | "company";

const SOURCE_META: Record<SourceKey, { label: string; Icon: typeof Landmark }> = {
  ba: { label: "", Icon: Landmark },
  arbeitnow: { label: "", Icon: Briefcase },
  company: { label: "", Icon: Globe },
};

const CITY_STATE: Record<string, string> = {
  münchen: "Bayern",
  munich: "Bayern",
  nürnberg: "Bayern",
  nuremberg: "Bayern",
  augsburg: "Bayern",
  regensburg: "Bayern",
  ingolstadt: "Bayern",
  würzburg: "Bayern",
  erlangen: "Bayern",
  fürth: "Bayern",
  bayreuth: "Bayern",
  passau: "Bayern",
  rosenheim: "Bayern",
  landshut: "Bayern",
  kempten: "Bayern",
  bamberg: "Bayern",
  ansbach: "Bayern",
  aschaffenburg: "Bayern",
  bayern: "Bayern",
  bavaria: "Bayern",
  frankfurt: "Hessen",
  "frankfurt am main": "Hessen",
  wiesbaden: "Hessen",
  kassel: "Hessen",
  darmstadt: "Hessen",
  offenbach: "Hessen",
  fulda: "Hessen",
  marburg: "Hessen",
  gießen: "Hessen",
  giessen: "Hessen",
  hanau: "Hessen",
  hessen: "Hessen",
  hesse: "Hessen",
  düsseldorf: "NRW",
  dusseldorf: "NRW",
  köln: "NRW",
  cologne: "NRW",
  dortmund: "NRW",
  essen: "NRW",
  duisburg: "NRW",
  bochum: "NRW",
  wuppertal: "NRW",
  bonn: "NRW",
  münster: "NRW",
  bielefeld: "NRW",
  aachen: "NRW",
  gelsenkirchen: "NRW",
  krefeld: "NRW",
  oberhausen: "NRW",
  hagen: "NRW",
  hamm: "NRW",
  solingen: "NRW",
  leverkusen: "NRW",
  "nordrhein-westfalen": "NRW",
  nrw: "NRW",
  stuttgart: "BaWü",
  mannheim: "BaWü",
  karlsruhe: "BaWü",
  freiburg: "BaWü",
  heidelberg: "BaWü",
  ulm: "BaWü",
  heilbronn: "BaWü",
  pforzheim: "BaWü",
  konstanz: "BaWü",
  reutlingen: "BaWü",
  tübingen: "BaWü",
  sindelfingen: "BaWü",
  "baden-württemberg": "BaWü",
  bw: "BaWü",
  hannover: "Niedersachsen",
  hanover: "Niedersachsen",
  braunschweig: "Niedersachsen",
  osnabrück: "Niedersachsen",
  oldenburg: "Niedersachsen",
  göttingen: "Niedersachsen",
  wolfsburg: "Niedersachsen",
  salzgitter: "Niedersachsen",
  hildesheim: "Niedersachsen",
  niedersachsen: "Niedersachsen",
  "lower saxony": "Niedersachsen",
  berlin: "Berlin",
  hamburg: "Hamburg",
  bremen: "Bremen",
  bremerhaven: "Bremen",
  dresden: "Sachsen",
  leipzig: "Sachsen",
  chemnitz: "Sachsen",
  zwickau: "Sachsen",
  sachsen: "Sachsen",
  saxony: "Sachsen",
  mainz: "RLP",
  koblenz: "RLP",
  trier: "RLP",
  ludwigshafen: "RLP",
  kaiserslautern: "RLP",
  "rheinland-pfalz": "RLP",
  kiel: "SH",
  lübeck: "SH",
  lubeck: "SH",
  flensburg: "SH",
  "schleswig-holstein": "SH",
  halle: "SA",
  magdeburg: "SA",
  dessau: "SA",
  "sachsen-anhalt": "SA",
  potsdam: "Brandenburg",
  cottbus: "Brandenburg",
  brandenburg: "Brandenburg",
  rostock: "MV",
  schwerin: "MV",
  greifswald: "MV",
  "mecklenburg-vorpommern": "MV",
  erfurt: "Thüringen",
  jena: "Thüringen",
  weimar: "Thüringen",
  gera: "Thüringen",
  thüringen: "Thüringen",
  thuringia: "Thüringen",
  saarbrücken: "Saarland",
  saarland: "Saarland",
};

const REMOTE_KEYWORDS = [
  "remote",
  "anywhere",
  "worldwide",
  "überall",
  "europe",
  "europa",
  "germany",
  "deutschland",
  "global",
];

function relativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function locationMatches(jobLocation: string | undefined, searchLocation: string): boolean {
  const search = searchLocation.toLowerCase().trim();
  if (!search) return true;
  if (!jobLocation?.trim()) return true;
  const job = jobLocation.toLowerCase().trim();
  if (REMOTE_KEYWORDS.some((k) => job.includes(k))) return true;
  if (job.includes(search) || search.includes(job)) return true;
  const findState = (loc: string) =>
    CITY_STATE[loc] ??
    Object.entries(CITY_STATE).find(([k]) => loc.includes(k) || k.includes(loc))?.[1];
  const jobState = findState(job);
  const searchState = findState(search);
  return !!(jobState && searchState && jobState === searchState);
}

export function JobSearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const runSearch = useServerFn(searchJobs);
  const runExtract = useServerFn(extractJobFromUrl);
  const { addJob } = useJobs();
  const { t } = useI18n();
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [sources, setSources] = useState<Record<SourceKey, boolean>>({
    ba: true,
    arbeitnow: true,
    company: true,
  });
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SuggestedJob[] | null>(null);
  const [accepted, setAccepted] = useState<Set<string>>(new Set());
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [accepting, setAccepting] = useState<Set<string>>(new Set());

  const reset = () => {
    setResults(null);
    setAccepted(new Set());
    setDismissed(new Set());
  };

  const handleSearch = async () => {
    if (role.trim().length < 2) {
      toast.error(t("search.needRole"));
      return;
    }
    const chosen = (Object.keys(sources) as SourceKey[]).filter((k) => sources[k]);
    if (chosen.length === 0) {
      toast.error(t("search.needSource"));
      return;
    }
    setLoading(true);
    reset();
    try {
      const res = await runSearch({ data: { role, location, sources: chosen } });
      setResults(res.suggestions);
      if (res.suggestions.length === 0) toast.info(t("search.noMatches"));
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("search.failed");
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (job: SuggestedJob) => {
    if (accepting.has(job.url)) return;
    setAccepting((prev) => new Set(prev).add(job.url));

    let description = job.description;
    let extracted: Awaited<ReturnType<typeof runExtract>> | undefined;
    try {
      // If this is a BA job, always extract via the BA URL (even if job.url is an
      // externeUrl company site) — the BA detail API has the full description.
      const extractUrl = job.baRefnr
        ? `https://www.arbeitsagentur.de/jobsuche/jobdetail/${job.baRefnr}`
        : job.url;
      extracted = await runExtract({ data: { url: extractUrl } });
      if (extracted.description) description = extracted.description;
    } catch {
      // fall back to the search result's snippet
    }

    addJob({
      company: job.company,
      title: job.title,
      url: job.url,
      description,
      status: "Wishlist",
      interviewerName: extracted?.recruiterName,
      interviewerEmail: extracted?.recruiterEmail,
      interviewerPhone: extracted?.recruiterPhone,
    });
    setAccepting((prev) => {
      const next = new Set(prev);
      next.delete(job.url);
      return next;
    });
    setAccepted((prev) => new Set(prev).add(job.url));
    toast.success(t("search.addedToast", { title: job.title }));
  };

  const handleDismiss = (job: SuggestedJob) => {
    setDismissed((prev) => new Set(prev).add(job.url));
  };

  const handleAddAll = () => {
    if (!results) return;
    const visible = results.filter((r) => locationMatches(r.location, location));
    const toAdd = visible.filter((r) => !accepted.has(r.url) && !dismissed.has(r.url));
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

  const getSourceLabel = (key: SourceKey) =>
    key === "company"
      ? t("search.srcCompany")
      : key === "arbeitnow"
        ? t("search.srcArbeitnow")
        : t("search.srcBA");

  const visibleResults =
    results === null ? null : results.filter((r) => locationMatches(r.location, location));

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[92vh] w-[768px] max-w-[92vw] flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-5">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Globe className="h-5 w-5 text-primary" />
            {t("search.title")}
          </DialogTitle>
          <DialogDescription>{t("search.desc")}</DialogDescription>
        </DialogHeader>

        <div className="shrink-0 space-y-4 px-6 py-5">
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div className="space-y-1.5">
              <Label htmlFor="js-role">{t("search.roleLabel")}</Label>
              <Input
                id="js-role"
                placeholder={t("search.rolePlaceholder")}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="js-loc">{t("search.locationLabel")}</Label>
              <Input
                id="js-loc"
                placeholder={t("search.locationPlaceholder")}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("search.sources")}
            </span>
            {(Object.keys(SOURCE_META) as SourceKey[]).map((key) => {
              const { Icon } = SOURCE_META[key];
              return (
                <label key={key} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={sources[key]}
                    onCheckedChange={(v) => setSources((s) => ({ ...s, [key]: !!v }))}
                  />
                  <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                  {getSourceLabel(key)}
                </label>
              );
            })}
            <Button onClick={handleSearch} disabled={loading} className="ml-auto gap-1.5">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ScanSearch className="h-4 w-4" />
              )}
              {loading ? t("search.searching") : t("search.searchBtn")}
            </Button>
          </div>
        </div>

        {results !== null && (
          <div className="border-t border-border">
            {/* Results bar */}
            <div className="flex items-center justify-between border-b border-border/50 bg-muted/20 px-6 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  {visibleResults!.length}{" "}
                  {visibleResults!.length === 1 ? t("search.suggestion") : t("search.suggestions")}
                </span>
                {(accepted.size > 0 || dismissed.size > 0) && (
                  <span className="text-xs text-muted-foreground">
                    · {accepted.size} {t("search.added")}, {dismissed.size} {t("search.dismissed")}
                  </span>
                )}
              </div>
              {visibleResults!.filter((r) => !accepted.has(r.url) && !dismissed.has(r.url)).length >
                0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddAll}
                  className="h-7 gap-1.5 text-xs"
                >
                  <Plus className="h-3 w-3" />
                  {t("search.addAll")}
                </Button>
              )}
            </div>

            {/* Job cards */}
            <ScrollArea className="h-[300px] w-full [&>[data-radix-scroll-area-viewport]>div]:!block">
              <div className="space-y-2 p-4 pr-5 w-full">
                {visibleResults!.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                      <Sparkles className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">{t("search.noResults")}</p>
                  </div>
                ) : (
                  visibleResults!.map((job) => {
                    const isAccepted = accepted.has(job.url);
                    const isDismissed = dismissed.has(job.url);
                    const SourceIcon = SOURCE_META[job.source].Icon;
                    const initial = (job.company || "?").trim().charAt(0).toUpperCase();
                    return (
                      <div
                        key={job.url}
                        className={[
                          "flex w-full gap-3 rounded-xl border p-3.5 transition-all duration-150 overflow-hidden",
                          isDismissed ? "opacity-30" : "",
                          isAccepted
                            ? "border-primary/30 bg-primary/5"
                            : "border-border bg-card hover:bg-muted/40",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        {/* Company avatar
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold text-muted-foreground">
                        {initial}
                      </div> */}

                        {/* Content */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2 min-w-0">
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground">
                                {job.title}
                              </p>
                              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                                {[job.company, job.location].filter(Boolean).join(" · ")}
                                {job.postedAt && (
                                  <span className="ml-1.5 text-[10px] text-muted-foreground/60">
                                    · {relativeDate(job.postedAt)}
                                  </span>
                                )}
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className="shrink-0 gap-1 border-border/60 py-0 text-[10px] font-normal text-muted-foreground whitespace-nowrap mt-1"
                            >
                              <SourceIcon className="h-2.5 w-2.5" />
                              {getSourceLabel(job.source)}
                            </Badge>
                          </div>
                          {job.description && (
                            <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
                              {job.description}
                            </p>
                          )}
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-primary/60 hover:text-primary max-w-full truncate"
                          >
                            {t("search.viewPosting")}{" "}
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          </a>
                        </div>

                        {/* Actions */}
                        <div className="flex w-[100px] shrink-0 flex-col items-end justify-between gap-1.5">
                          {isAccepted ? (
                            <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary whitespace-nowrap">
                              <Check className="h-3 w-3" />
                              {t("search.addedBtn")}
                            </span>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleAccept(job)}
                                disabled={isDismissed || accepting.has(job.url)}
                                className="h-7 gap-1 px-3 text-xs whitespace-nowrap"
                              >
                                {accepting.has(job.url) ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Plus className="h-3 w-3" />
                                )}
                                {t("search.addBtn")}
                              </Button>
                              {!isDismissed && (
                                <button
                                  onClick={() => handleDismiss(job)}
                                  className="text-xs text-muted-foreground/70 hover:text-muted-foreground whitespace-nowrap"
                                >
                                  {t("search.skipBtn")}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </ScrollArea>
          </div>
        )}

        <DialogFooter className="shrink-0 border-t border-border px-6 py-3 ">
          <Button variant="ghost" onClick={() => close(false)}>
            {t("search.done")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
