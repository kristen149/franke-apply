import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Radar,
  Plus,
  X,
  MapPin,
  Loader2,
  Wifi,
  Pause,
  Play,
  Trash2,
  Shield,
  Navigation,
  Briefcase,
  Search,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  saveJobAlertPreference,
  getJobAlertPreferences,
  deleteJobAlertPreference,
  togglePreferenceActive,
  type JobAlertPreference,
} from "@/lib/jobAlerts.functions";
import { toast } from "sonner";

const POPULAR_CITIES = [
  "Berlin",
  "Munich",
  "Hamburg",
  "Frankfurt",
  "Cologne",
  "Stuttgart",
  "Düsseldorf",
  "Leipzig",
  "Dresden",
  "Nuremberg",
];

export function JobAlertPreferences() {
  const [preferences, setPreferences] = useState<JobAlertPreference[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [positionText, setPositionText] = useState("");
  const [preferredLocation, setPreferredLocation] = useState("");
  const [includeRemote, setIncludeRemote] = useState(true);
  const [radiusKm, setRadiusKm] = useState(300);

  const runSave = useServerFn(saveJobAlertPreference);
  const runGet = useServerFn(getJobAlertPreferences);
  const runDelete = useServerFn(deleteJobAlertPreference);
  const runToggle = useServerFn(togglePreferenceActive);

  const loadPreferences = async () => {
    try {
      const prefs = await runGet();
      setPreferences(prefs);
    } catch (e) {
      console.error("Failed to load preferences:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreferences();
  }, []);

  const handleAdd = async () => {
    if (!positionText.trim()) {
      toast.error("Please enter a job position.");
      return;
    }

    // Check for duplicates
    if (preferences.some((p) => p.positionText.toLowerCase() === positionText.trim().toLowerCase())) {
      toast.error("This position is already in your alerts.");
      return;
    }

    setSaving(true);
    try {
      const pref = await runSave({
        data: {
          positionText: positionText.trim(),
          preferredLocation: preferredLocation.trim() || undefined,
          includeRemote,
          radiusKm,
        },
      });
      setPreferences((prev) => [pref, ...prev]);
      setPositionText("");
      setPreferredLocation("");
      setRadiusKm(300);
      toast.success("Job alert preference saved!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save preference.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await runDelete({ data: { id } });
      setPreferences((prev) => prev.filter((p) => p.id !== id));
      toast.success("Preference removed.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to remove.");
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      await runToggle({ data: { id, isActive } });
      setPreferences((prev) => prev.map((p) => (p.id === id ? { ...p, isActive } : p)));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update.");
    }
  };

  return (
    <section id="job-alerts" className="rounded-2xl border border-border bg-card p-6 shadow-soft scroll-mt-20">
      <div className="flex items-start justify-between gap-4 border-b border-border/60 pb-4">
        <div className="space-y-1">
          <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-foreground">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Radar className="h-4.5 w-4.5 animate-pulse" />
            </div>
            Job Alert Settings
          </h2>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-md">
            Define your target positions and search radius. Our AI matching engine scans job sites to alert you as soon as matching roles appear.
          </p>
        </div>
      </div>

      {/* Add new preference form */}
      <div className="relative mt-6 overflow-hidden rounded-xl border border-border bg-muted/20 p-5 space-y-5 before:absolute before:top-0 before:left-0 before:right-0 before:h-[2px] before:bg-gradient-to-r before:from-primary/20 before:via-primary/50 before:to-primary/20">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ja-position" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
              Target Job Position
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
              <Input
                id="ja-position"
                value={positionText}
                onChange={(e) => setPositionText(e.target.value)}
                placeholder="e.g. Fullstack Developer, Product Manager..."
                maxLength={120}
                className="pl-9 h-10 border-border/80 focus-visible:ring-primary/20 bg-card"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAdd();
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ja-location" className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              Preferred Location (Optional)
            </Label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
              <Input
                id="ja-location"
                value={preferredLocation}
                onChange={(e) => setPreferredLocation(e.target.value)}
                placeholder="e.g. Berlin, Munich, or leave empty for all"
                maxLength={100}
                className="pl-9 h-10 border-border/80 focus-visible:ring-primary/20 bg-card"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAdd();
                }}
              />
            </div>
          </div>
        </div>

        {/* Popular cities */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 block">
            Or select a popular hub
          </span>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_CITIES.map((city) => {
              const isSelected = preferredLocation.toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  onClick={() => setPreferredLocation(city)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-all duration-200 border cursor-pointer ${isSelected
                    ? "bg-primary border-primary text-primary-foreground shadow-xs shadow-primary/15"
                    : "bg-card border-border/80 text-muted-foreground hover:bg-secondary hover:text-foreground hover:border-border active:scale-95"
                    }`}
                >
                  {city}
                </button>
              );
            })}
          </div>
        </div>

        {/* Radius slider */}
        {preferredLocation.trim() && (
          <div className="space-y-3 rounded-lg border border-border/40 bg-card p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-primary rotate-45" />
                Proximity Radius
              </Label>
              <span className="text-xs font-bold bg-primary-soft text-primary px-2 py-0.5 rounded-full">
                {radiusKm === 0 ? "Exact city" : `${radiusKm} km`}
              </span>
            </div>
            <Slider
              value={[radiusKm]}
              onValueChange={([v]) => setRadiusKm(v)}
              min={0}
              max={1000}
              step={10}
              className="w-full py-1 cursor-pointer"
            />
            <div className="flex justify-between text-[9px] font-medium text-muted-foreground">
              <span>0 km (exact city)</span>
              <span>500 km</span>
              <span>1000 km</span>
            </div>
          </div>
        )}

        {/* Include remote toggle */}
        <div className="flex items-center justify-between rounded-lg border border-border/40 bg-card p-3.5 shadow-2xs">
          <div className="space-y-0.5">
            <Label
              htmlFor="ja-remote"
              className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
            >
              <Wifi className="h-3.5 w-3.5 text-primary" />
              Include Remote Jobs
            </Label>
            <p className="text-[10px] text-muted-foreground">Match remote listings across Germany</p>
          </div>
          <Switch id="ja-remote" checked={includeRemote} onCheckedChange={setIncludeRemote} />
        </div>

        <Button
          onClick={handleAdd}
          disabled={saving || !positionText.trim()}
          className="w-full h-10 gap-2.5 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold rounded-lg shadow-sm shadow-primary/10 hover:shadow-md hover:shadow-primary/20 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none cursor-pointer flex items-center justify-center"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Generating AI Embedding...
            </>
          ) : (
            <>
              <Plus className="h-4.5 w-4.5" /> Save Preference
            </>
          )}
        </Button>
      </div>

      {/* Saved preferences list */}
      <div className="mt-8 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Active Alert Profiles
          </span>
          <span className="text-[10px] font-medium text-muted-foreground/75 bg-muted px-2 py-0.5 rounded-md">
            {preferences.length} {preferences.length === 1 ? "alert" : "alerts"}
          </span>
        </div>

        <div className="space-y-2.5">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" /> Loading alert preferences...
            </div>
          ) : preferences.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/80 bg-muted/10 p-8 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Radar className="h-5 w-5 text-muted-foreground/50" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">No active preferences</p>
                <p className="text-[11px] text-muted-foreground max-w-[240px] mx-auto leading-relaxed">
                  Add target roles above to begin automatically monitoring new job listings.
                </p>
              </div>
            </div>
          ) : (
            preferences.map((pref) => (
              <div
                key={pref.id}
                className={`group relative flex items-center justify-between rounded-xl border p-4 transition-all duration-300 ${pref.isActive
                  ? "bg-card border-border/80 shadow-2xs hover:border-primary/30 hover:shadow-xs"
                  : "bg-muted/10 border-border/40 opacity-70"
                  }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-foreground truncate">
                      {pref.positionText}
                    </span>
                    {pref.isActive ? (
                      <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full border border-emerald-100/50 dark:border-emerald-900/30">
                        <span className="relative flex h-1.5 w-1.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                        </span>
                        Live
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted border border-border/80 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60" />
                        Paused
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                    {pref.preferredLocation ? (
                      <span className="flex items-center gap-1 text-[11px]">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground/80" />
                        {pref.preferredLocation}
                        <span className="text-muted-foreground/60">
                          ({pref.radiusKm === 0 ? "exact city" : `within ${pref.radiusKm}km`})
                        </span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px]">
                        <Globe className="h-3.5 w-3.5 text-muted-foreground/80" />
                        Any location
                      </span>
                    )}
                    {pref.includeRemote && (
                      <span className="flex items-center gap-1 rounded-full bg-blue-50/70 dark:bg-blue-950/20 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:text-blue-400 border border-blue-100/50 dark:border-blue-900/20">
                        <Wifi className="h-2.5 w-2.5" />
                        Remote included
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1 ml-2 shrink-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted/80 rounded-lg cursor-pointer"
                    onClick={() => handleToggle(pref.id, !pref.isActive)}
                    title={pref.isActive ? "Pause alerts" : "Resume alerts"}
                  >
                    {pref.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg cursor-pointer"
                    onClick={() => handleDelete(pref.id)}
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
