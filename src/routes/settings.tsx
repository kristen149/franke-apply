import { createFileRoute } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LangSwitcher } from "@/components/LangSwitcher";
import { toast } from "sonner";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, upgrade } = useAuth();
  const { t } = useI18n();

  const features = ["feature.unlimited", "feature.din", "feature.intel", "feature.pdf"] as const;
  const isPremium = user?.plan === "premium";

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("settings.title")}</h1>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">{t("settings.account")}</h2>
            <div className="mt-3 space-y-1">
              <div className="font-medium">{user?.fullName}</div>
              <div className="text-sm text-muted-foreground">{user?.email}</div>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-surface p-3">
              <span className="text-sm text-muted-foreground">{t("settings.plan")}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isPremium ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>
                {isPremium ? t("settings.premium") : t("settings.free")}
              </span>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-surface p-3">
              <span className="text-sm text-muted-foreground">{t("settings.lang")}</span>
              <LangSwitcher />
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border-2 border-primary bg-gradient-to-br from-primary-soft to-card p-6 shadow-card">
            <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/15 blur-2xl" />
            <div className="relative">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <Sparkles className="h-3.5 w-3.5" /> {t("settings.premium")}
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-bold">€14.99</span>
                <span className="text-sm text-muted-foreground">{t("settings.month")}</span>
              </div>
              <ul className="mt-5 space-y-2.5">
                {features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-3 w-3" />
                    </div>
                    {t(f)}
                  </li>
                ))}
              </ul>
              <Button
                size="lg"
                className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary-hover"
                disabled={isPremium}
                onClick={() => { upgrade(); toast.success("Welcome to Premium ✨"); }}
              >
                {isPremium ? t("settings.manageBilling") : t("settings.upgradeNow")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
