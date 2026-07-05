import { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, Settings2, ChevronDown, ChevronUp } from "lucide-react";

export function CookieConsentBanner() {
  const { t } = useI18n();
  const [showBanner, setShowBanner] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [functionalConsent, setFunctionalConsent] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("fa.cookie_consent");
      if (!stored) {
        setShowBanner(true);
      } else {
        const parsed = JSON.parse(stored);
        if (parsed.functional === false) {
          setFunctionalConsent(false);
        }
      }
    } catch {
      setShowBanner(true);
    }
  }, []);

  const handleAcceptAll = () => {
    const consent = { necessary: true, functional: true };
    localStorage.setItem("fa.cookie_consent", JSON.stringify(consent));
    setShowBanner(false);
  };

  const handleDeclineAll = () => {
    const consent = { necessary: true, functional: false };
    localStorage.setItem("fa.cookie_consent", JSON.stringify(consent));
    setFunctionalConsent(false);
    clearFunctionalCaches();
    setShowBanner(false);
  };

  const handleSaveSelection = () => {
    const consent = { necessary: true, functional: functionalConsent };
    localStorage.setItem("fa.cookie_consent", JSON.stringify(consent));
    if (!functionalConsent) {
      clearFunctionalCaches();
    }
    setShowBanner(false);
  };

  const clearFunctionalCaches = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (
          k.startsWith("fa_ats_") ||
          k.startsWith("fa_job_ats_") ||
          k.startsWith("fa_salary_") ||
          k.startsWith("fa.ats_count.") ||
          k.startsWith("fa.ref_credits.") ||
          k.startsWith("fa.ref_list.") ||
          k.startsWith("fa.has_comm.")
        ) {
          localStorage.removeItem(k);
        }
      });
    } catch (e) {
      console.error("Failed to clear functional caches:", e);
    }
  };

  if (!showBanner) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 animate-in slide-in-from-bottom-5 duration-300">
      <div className="rounded-2xl border border-white/20 dark:border-white/10 bg-background/80 dark:bg-background/90 backdrop-blur-xl p-5 shadow-2xl transition-all">
        {/* Banner Header */}
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Shield className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              {t("cookies.title")}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {t("cookies.bannerText")}
            </p>
          </div>
        </div>

        {/* Categories Details (Customize Mode) */}
        {showCustomize && (
          <div className="mt-4 pt-4 border-t border-border space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Strictly Necessary */}
            <div className="flex gap-3 items-start">
              <div className="mt-0.5">
                <Checkbox id="necessary" checked disabled />
              </div>
              <div className="space-y-0.5">
                <label
                  htmlFor="necessary"
                  className="text-xs font-semibold text-foreground cursor-not-allowed"
                >
                  {t("cookies.necessary.title")}
                </label>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {t("cookies.necessary.desc")}
                </p>
              </div>
            </div>

            {/* Functional Caching */}
            <div className="flex gap-3 items-start">
              <div className="mt-0.5">
                <Checkbox
                  id="functional"
                  checked={functionalConsent}
                  onCheckedChange={(checked) => setFunctionalConsent(!!checked)}
                />
              </div>
              <div className="space-y-0.5">
                <label
                  htmlFor="functional"
                  className="text-xs font-semibold text-foreground cursor-pointer"
                >
                  {t("cookies.functional.title")}
                </label>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {t("cookies.functional.desc")}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Buttons Action Area */}
        <div className="mt-5 flex flex-wrap gap-2 justify-end">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowCustomize(!showCustomize)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted shrink-0 gap-1"
          >
            {showCustomize ? <ChevronUp className="h-3 w-3" /> : <Settings2 className="h-3 w-3" />}
            {showCustomize ? t("common.cancel") : t("cookies.preferences")}
          </Button>

          {showCustomize ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDeclineAll}
                className="text-xs font-medium border-border/80 text-foreground hover:bg-muted"
              >
                {t("cookies.declineAll")}
              </Button>
              <Button
                size="sm"
                onClick={handleSaveSelection}
                className="text-xs font-medium bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs"
              >
                {t("cookies.acceptSelected")}
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={handleDeclineAll}
                className="text-xs font-medium border-border/80 text-foreground hover:bg-muted"
              >
                {t("cookies.declineAll")}
              </Button>
              <Button
                size="sm"
                onClick={handleAcceptAll}
                className="text-xs font-medium bg-primary text-primary-foreground hover:bg-primary-hover shadow-xs"
              >
                {t("cookies.acceptAll")}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
