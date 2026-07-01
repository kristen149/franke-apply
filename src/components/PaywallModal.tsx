import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useNavigate } from "@tanstack/react-router";

export function PaywallModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const features = ["feature.unlimited", "feature.din", "feature.intel", "feature.pdf"] as const;

  const handleUpgrade = () => {
    onOpenChange(false);
    navigate({ to: "/settings" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <div className="mx-auto -mt-2 mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft">
          <Sparkles className="h-6 w-6 text-primary" />
        </div>
        <DialogHeader className="text-center sm:text-center">
          <DialogTitle className="text-xl">{t("paywall.title")}</DialogTitle>
          <DialogDescription>{t("paywall.sub")}</DialogDescription>
        </DialogHeader>
        <div className="my-2 rounded-xl border bg-primary-soft/40 p-4">
          <div className="flex flex-col items-center justify-center gap-0.5">
            <div className="text-sm text-muted-foreground line-through decoration-red-500/50 decoration-2 font-medium">
              €14.99
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-3xl font-bold text-foreground">€7.99</span>
              <span className="text-sm text-muted-foreground">{t("settings.month")}</span>
            </div>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                {t(f)}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <Button
            className="w-full bg-primary text-primary-foreground hover:bg-primary-hover"
            onClick={handleUpgrade}
          >
            {t("paywall.cta")}
          </Button>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("paywall.later")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
