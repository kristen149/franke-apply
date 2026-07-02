import { useState, useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import {
  Radar,
  ExternalLink,
  MapPin,
  X,
  Loader2,
  Wifi,
  Building2,
  Landmark,
  Globe,
  Navigation,
  Settings,
  Sparkles,
  Clock,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getJobAlerts,
  dismissAlert,
  markAlertRead,
  type JobAlert,
} from "@/lib/jobAlerts.functions";
import { toast } from "sonner";

const SOURCE_LABELS: Record<string, { label: string; icon: typeof Globe; color: string }> = {
  ba: {
    label: "Bundesagentur für Arbeit",
    icon: Landmark,
    color: "text-indigo-600 bg-indigo-50/70 border-indigo-100/50 dark:text-indigo-400 dark:bg-indigo-950/20 dark:border-indigo-900/30",
  },
  arbeitnow: {
    label: "Arbeitnow",
    icon: Globe,
    color: "text-emerald-600 bg-emerald-50/70 border-emerald-100/50 dark:text-emerald-400 dark:bg-emerald-950/20 dark:border-emerald-900/30",
  },
  remotive: {
    label: "Remotive",
    icon: Globe,
    color: "text-sky-600 bg-sky-50/70 border-sky-100/50 dark:text-sky-400 dark:bg-sky-950/20 dark:border-sky-900/30",
  },
  company: {
    label: "Company Portal",
    icon: Building2,
    color: "text-muted-foreground bg-muted border-border/80",
  },
};

type MatchTier = {
  ringColor: string;
  glowClass: string;
  bgTint: string;
  gradientStart: string;
  gradientEnd: string;
  dotColor: string;
};

function getMatchTier(similarity: number): MatchTier {
  if (similarity >= 0.92) {
    return {
      ringColor: "text-emerald-500",
      glowClass: "drop-shadow-[0_0_6px_rgba(16,185,129,0.5)]",
      bgTint: "bg-emerald-50/10 dark:bg-emerald-950/5",
      gradientStart: "#10b981",
      gradientEnd: "#06b6d4",
      dotColor: "#06b6d4",
    };
  }
  if (similarity >= 0.85) {
    return {
      ringColor: "text-blue-500",
      glowClass: "drop-shadow-[0_0_6px_rgba(59,130,246,0.5)]",
      bgTint: "bg-blue-50/10 dark:bg-blue-950/5",
      gradientStart: "#3b82f6",
      gradientEnd: "#6366f1",
      dotColor: "#6366f1",
    };
  }
  if (similarity >= 0.70) {
    return {
      ringColor: "text-amber-500",
      glowClass: "drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]",
      bgTint: "bg-amber-50/10 dark:bg-amber-950/5",
      gradientStart: "#f59e0b",
      gradientEnd: "#ef4444",
      dotColor: "#ef4444",
    };
  }
  return {
    ringColor: "text-slate-400",
    glowClass: "",
    bgTint: "bg-muted/5",
    gradientStart: "#94a3b8",
    gradientEnd: "#64748b",
    dotColor: "#64748b",
  };
}

export function JobAlertsFeed() {
  const [alerts, setAlerts] = useState<JobAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const runGetAlerts = useServerFn(getJobAlerts);
  const runDismiss = useServerFn(dismissAlert);
  const runMarkRead = useServerFn(markAlertRead);

  useEffect(() => {
    const totalPages = Math.ceil(alerts.length / ITEMS_PER_PAGE);
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [alerts, currentPage]);

  useEffect(() => {
    const loadAlerts = async () => {
      try {
        const data = await runGetAlerts();
        setAlerts(data);

        // Mark unread alerts as read on load
        const unread = data.filter((a) => !a.isRead);
        for (const a of unread) {
          runMarkRead({ data: { id: a.id } }).catch(() => { });
        }
      } catch (e) {
        console.error("Failed to load job alerts:", e);
      } finally {
        setLoading(false);
      }
    };
    loadAlerts();
  }, []);

  const handleDismiss = async (id: string) => {
    try {
      await runDismiss({ data: { id } });
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch {
      toast.error("Failed to dismiss alert.");
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading job alerts...
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4 bg-muted/10">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-amber-500 text-white shadow-sm shadow-primary/10">
            <Radar className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Matched Job Feed</h2>
            <p className="text-[11px] text-muted-foreground font-medium">
              {alerts.length > 0 ? `${alerts.length} recommendation matches` : "No matches yet"}
            </p>
          </div>
        </div>

        {/* Live scanning indicator */}
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100/50 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-300">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
          </span>
          <span className="text-[9px] font-extrabold uppercase tracking-widest">Live</span>
        </div>
      </div>

      {/* Alert list */}
      {alerts.length === 0 ? (
        <div className="flex flex-col items-center gap-4 p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 shadow-inner">
            <Radar className="h-7 w-7 text-primary" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">No matches generated yet</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
              Ensure you have job alert preferences saved on the left. The matching engine will scan and stream compatibility recommendations here.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="p-5 space-y-4">
            {alerts
              .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
              .map((alert, i) => {
                const source = SOURCE_LABELS[alert.job.source] || SOURCE_LABELS.company;
                const SourceIcon = source.icon;
                const simPercent = Math.round(alert.similarity * 100);
                const tier = getMatchTier(alert.similarity);

                // SVG ring logic (increased size for stunning visual match score)
                const radius = 28;
                const strokeWidth = 5;
                const circumference = 2 * Math.PI * radius;
                const strokeDashoffset = circumference - alert.similarity * circumference;

                // Glowing tip indicator coordinates (radar sweep dot at current percent)
                const theta = -Math.PI / 2 + 2 * Math.PI * alert.similarity;
                const dotX = 36 + radius * Math.cos(theta);
                const dotY = 36 + radius * Math.sin(theta);

                return (
                  <div
                    key={alert.id}
                    className={`group relative flex flex-col md:flex-row md:items-start justify-between gap-4 p-5 rounded-xl border border-border bg-card shadow-2xs hover:border-primary/20 hover:shadow-soft hover:-translate-y-0.5 transition-all duration-300 ${!alert.isRead
                      ? "before:absolute before:left-0 before:top-4 before:bottom-4 before:w-[3px] before:bg-primary before:rounded-r"
                      : ""
                      }`}
                    style={{
                      animationDelay: `${i * 50}ms`,
                      animation: "fadeInUp 0.3s ease-out forwards",
                      opacity: 0,
                    }}
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <a
                            href={alert.job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-bold text-foreground hover:text-primary transition-colors line-clamp-1 flex items-center gap-1.5"
                          >
                            {alert.job.title}
                            <ExternalLink className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 text-muted-foreground transition-opacity" />
                          </a>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          {alert.job.company && (
                            <span className="flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-muted-foreground/80" />
                              {alert.job.company}
                            </span>
                          )}
                          {alert.job.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-muted-foreground/80" />
                              {alert.job.location}
                              {alert.distanceKm != null && (
                                <span className="text-muted-foreground/60 font-medium">
                                  · {Math.round(alert.distanceKm)}km away
                                </span>
                              )}
                            </span>
                          )}
                          {alert.job.isRemote && (
                            <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold bg-blue-50/50 dark:bg-blue-950/20 px-1.5 py-0.2 rounded">
                              <Wifi className="h-3 w-3" />
                              Remote
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Source details and timestamp */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${source.color}`}>
                          <SourceIcon className="h-2.5 w-2.5" />
                          {source.label}
                        </span>
                        {alert.job.postedAt && (
                          <span className="text-[10px] text-muted-foreground/75 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(alert.job.postedAt).toLocaleDateString("de-DE")}
                          </span>
                        )}
                      </div>

                      {/* Match Insights block */}
                      <div className={`p-3 rounded-lg border border-border/50 ${tier.bgTint} space-y-1.5`}>
                        <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground/90 uppercase tracking-wider">
                          <span className="flex items-center gap-1">
                            Match Insights
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                          <div className="flex items-center gap-1 text-muted-foreground truncate">
                            <span className="h-1 w-1 rounded-full bg-primary/70 shrink-0" />
                            <span className="text-muted-foreground/80 shrink-0">Alert position:</span>
                            <span className="font-semibold text-foreground truncate ml-0.5">"{alert.positionText}"</span>
                          </div>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <span className="h-1 w-1 rounded-full bg-primary/70 shrink-0" />
                            <span className="text-muted-foreground/80 shrink-0">Proximity:</span>
                            <span className="font-semibold text-foreground ml-0.5">
                              {alert.job.isRemote ? (
                                "Remote option matched"
                              ) : alert.distanceKm != null ? (
                                `Within radius (${Math.round(alert.distanceKm)}km)`
                              ) : (
                                "Location met"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Radial progress and actions */}
                    <div className="flex flex-row md:flex-col items-center md:items-center justify-between md:justify-center gap-4 shrink-0 min-w-[130px] border-t md:border-t-0 pt-4 md:pt-0 border-border/40">

                      {/* Premium Radial Gauge (Stunning and Visible Match Score) */}
                      <div className="relative flex items-center justify-center h-18 w-18 shrink-0">
                        <svg className="w-18 h-18 transform -rotate-90 overflow-visible">
                          <defs>
                            <linearGradient id={`grad-${alert.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor={tier.gradientStart} />
                              <stop offset="100%" stopColor={tier.gradientEnd} />
                            </linearGradient>
                          </defs>
                          {/* Segmented/Dashed Outer scale line for radar visualization */}
                          <circle
                            cx="36"
                            cy="36"
                            r={radius}
                            className="stroke-muted/25 dark:stroke-muted/10"
                            strokeWidth={1.5}
                            strokeDasharray="3 3"
                            fill="transparent"
                          />
                          {/* Standard Track Circle */}
                          <circle
                            cx="36"
                            cy="36"
                            r={radius}
                            className="stroke-muted/5 dark:stroke-muted/5"
                            strokeWidth={strokeWidth}
                            fill="transparent"
                          />
                          {/* Glowing Gradient Progress Arc */}
                          <circle
                            cx="36"
                            cy="36"
                            r={radius}
                            stroke={`url(#grad-${alert.id})`}
                            className={`${tier.glowClass} transition-all duration-500 ease-out`}
                            strokeWidth={strokeWidth}
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                          />
                          {/* Glowing radar sweep indicator dot at exact percentage tip */}
                          {alert.similarity > 0 && (
                            <circle
                              cx={dotX}
                              cy={dotY}
                              r={3.5}
                              fill={tier.dotColor}
                              className={tier.glowClass}
                            />
                          )}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-base font-black text-foreground tracking-tight leading-none">{simPercent}%</span>
                          <span className="text-[9px] font-extrabold text-muted-foreground/85 uppercase tracking-widest mt-0.5">match</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex md:w-full items-center md:flex-col gap-2 pt-1">
                        <a
                          href={alert.job.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-hover shadow-2xs shadow-primary/10 hover:shadow-xs transition-all cursor-pointer"
                        >
                          View Job <ExternalLink className="h-3 w-3" />
                        </a>
                        <button
                          onClick={() => handleDismiss(alert.id)}
                          className="flex items-center justify-center gap-1 py-1.5 px-3 text-xs font-bold text-muted-foreground/80 hover:text-destructive rounded-lg hover:bg-destructive/5 transition-all cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Pagination Footer */}
          {Math.ceil(alerts.length / ITEMS_PER_PAGE) > 1 && (
            <div className="flex items-center justify-between border-t border-border/60 px-5 py-4 bg-muted/10">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="h-8.5 text-xs font-semibold hover:bg-secondary cursor-pointer"
              >
                Previous
              </Button>

              <div className="flex items-center gap-1">
                {Array.from({ length: Math.ceil(alerts.length / ITEMS_PER_PAGE) }, (_, idx) => idx + 1).map((pageNum) => (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-7.5 min-w-[30px] px-2 text-xs font-semibold cursor-pointer ${currentPage === pageNum
                      ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                      : "text-muted-foreground hover:bg-secondary border-transparent hover:border-border"
                      }`}
                  >
                    {pageNum}
                  </Button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(Math.ceil(alerts.length / ITEMS_PER_PAGE), p + 1))}
                disabled={currentPage === Math.ceil(alerts.length / ITEMS_PER_PAGE)}
                className="h-8.5 text-xs font-semibold hover:bg-secondary cursor-pointer"
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Inline keyframes for animation */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
