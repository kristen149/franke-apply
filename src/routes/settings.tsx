import { useState, useEffect, useRef } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { Check, Sparkles, Trash2, Shield, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LangSwitcher } from "@/components/LangSwitcher";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { loadPayPalSdk } from "@/lib/paypal";
import { createPayPalOrder, capturePayPalOrder } from "@/utils/payments.functions";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { user, upgrade, updateProfile, deleteAccount } = useAuth();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [paypalButtonsRendered, setPaypalButtonsRendered] = useState(false);
  const paypalContainerRef = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const navigate = useNavigate();

  const features = [
    "feature.unlimited",
    "feature.din",
    "feature.ats",
    "feature.salary",
    "feature.search",
    "feature.cancel",
  ] as const;
  const isPremium = user?.plan === "premium";

  useEffect(() => {
    if (isPremium) return;

    let isMounted = true;
    const clientId = import.meta.env.VITE_PAYPAL_CLIENT_ID || "sb";

    loadPayPalSdk(clientId)
      .then(() => {
        if (!isMounted || !window.paypal || paypalButtonsRendered) return;

        // Clear container to avoid double-rendering in React dev mode
        if (paypalContainerRef.current) {
          paypalContainerRef.current.innerHTML = "";
        }

        window.paypal
          .Buttons({
            style: {
              layout: "vertical",
              color: "blue",
              shape: "rect",
              label: "pay",
            },
            createOrder: async () => {
              try {
                setCheckoutLoading(true);
                const orderId = await createPayPalOrder();
                return orderId;
              } catch (error: any) {
                toast.error(error.message || "Failed to initiate payment");
                throw error;
              } finally {
                setCheckoutLoading(false);
              }
            },
            onApprove: async (data: any) => {
              try {
                setCheckoutLoading(true);
                const success = await capturePayPalOrder({ data: { orderId: data.orderID } });
                if (success) {
                  upgrade();
                  toast.success("Welcome to Premium ✨");
                } else {
                  toast.error("Payment could not be captured.");
                }
              } catch (error: any) {
                toast.error(error.message || "Failed to verify payment");
              } finally {
                setCheckoutLoading(false);
              }
            },
            onError: (err: any) => {
              console.error("PayPal Error:", err);
              toast.error("PayPal checkout encountered an error.");
            },
          })
          .render("#paypal-button-container");

        setPaypalButtonsRendered(true);
      })
      .catch((err) => {
        console.error("Failed to load PayPal SDK:", err);
        toast.error("Could not load PayPal system");
      });

    return () => {
      isMounted = false;
    };
  }, [isPremium, paypalButtonsRendered]);

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.profile?.phone ?? "");
  const [addressLine, setAddressLine] = useState(user?.profile?.addressLine ?? "");
  const [postalCode, setPostalCode] = useState(user?.profile?.postalCode ?? "");
  const [city, setCity] = useState(user?.profile?.city ?? "");
  const [country, setCountry] = useState(user?.profile?.country ?? "Germany");
  const [confirmText, setConfirmText] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName ?? "");
      setPhone(user.profile?.phone ?? "");
      setAddressLine(user.profile?.addressLine ?? "");
      setPostalCode(user.profile?.postalCode ?? "");
      setCity(user.profile?.city ?? "");
      setCountry(user.profile?.country ?? "Germany");
    }
  }, [user]);

  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash) {
        const id = window.location.hash.slice(1);
        const el = document.getElementById(id);
        if (el) {
          setTimeout(() => {
            el.scrollIntoView({ behavior: "smooth" });
          }, 150);
        }
      }
    };
    handleHash();
    // Also watch for hash changes
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim() || user.fullName,
        profile: {
          phone: phone.trim(),
          addressLine: addressLine.trim(),
          postalCode: postalCode.trim(),
          city: city.trim(),
          country: country.trim(),
        },
      });
      toast.success(t("settings.profileSaved"));
    } catch (err: any) {
      toast.error(err.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    deleteAccount();
    toast.success(t("settings.accountDeleted"));
    navigate({ to: "/auth", replace: true });
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">
        <Alert className="mb-6 bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900/50">
          <Info className="h-4 w-4 !text-blue-600 dark:!text-blue-400" />
          <AlertTitle className="font-semibold text-blue-950 dark:text-blue-200">
            Under Active Development
          </AlertTitle>
          <AlertDescription className="text-blue-800/90 dark:text-blue-300/90 leading-relaxed">
            We’re still improving our product. If you'd like to suggest or promote new features,
            please visit the{" "}
            <Link
              to="/support"
              className="font-medium underline underline-offset-4 hover:text-blue-950 dark:hover:text-blue-100 transition-colors"
            >
              Support & Feedback
            </Link>{" "}
            section and share your ideas with us. To support us and unlock more AI features, you can
            subscribe for €7.99/month and enjoy unlimited AI ATS checks.
          </AlertDescription>
        </Alert>

        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("settings.title")}</h1>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              {t("settings.account")}
            </h2>
            <div className="mt-3 space-y-1">
              <div className="font-medium">{user?.fullName}</div>
              <div className="text-sm text-muted-foreground">{user?.email}</div>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-surface p-3">
              <span className="text-sm text-muted-foreground">{t("settings.plan")}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isPremium ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
              >
                {isPremium ? t("settings.premium") : t("settings.free")}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-surface p-3">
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
              <div className="mt-3 flex flex-col gap-1">
                <div className="text-sm text-muted-foreground line-through decoration-red-500/50 decoration-2 font-medium">
                  €14.99
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold">€7.99</span>
                  <span className="text-sm text-muted-foreground">{t("settings.month")}</span>
                </div>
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
              {isPremium ? (
                <Button
                  size="lg"
                  className="mt-6 w-full bg-primary text-primary-foreground hover:bg-primary-hover"
                  onClick={() =>
                    toast.info(
                      "To manage your billing, please check your PayPal account subscriptions.",
                    )
                  }
                >
                  {t("settings.manageBilling")}
                </Button>
              ) : (
                <div className="mt-6">
                  {!paypalButtonsRendered && (
                    <div className="flex h-12 items-center justify-center rounded-lg border bg-surface text-sm text-muted-foreground animate-pulse">
                      Loading PayPal...
                    </div>
                  )}
                  <div
                    id="paypal-button-container"
                    ref={paypalContainerRef}
                    className="w-full relative z-10"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Personal Information */}
        <section className="mt-8 rounded-2xl border bg-card p-6 shadow-soft">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{t("settings.personalInfo")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("settings.personalInfoHelp")}</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
              <Shield className="h-3.5 w-3.5" /> GDPR
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName">{t("settings.fullName")}</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">{t("settings.phone")}</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+49 ..."
                maxLength={30}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="addressLine">{t("settings.address")}</Label>
              <Input
                id="addressLine"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Musterstraße 12"
                maxLength={150}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="postalCode">{t("settings.postalCode")}</Label>
              <Input
                id="postalCode"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                maxLength={15}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city">{t("settings.city")}</Label>
              <Input
                id="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="country">{t("settings.country")}</Label>
              <Input
                id="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                maxLength={80}
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              {t("settings.privacyNote")}{" "}
              <Link to="/privacy" className="text-primary underline">
                {t("settings.privacyPolicy")}
              </Link>
              .
            </p>
            <Button
              onClick={saveProfile}
              disabled={saving}
              className="bg-primary text-primary-foreground hover:bg-primary-hover"
            >
              {saving ? "Saving..." : t("settings.save")}
            </Button>
          </div>
        </section>

        {/* Danger zone */}
        <section className="mt-8 rounded-2xl border border-destructive/40 bg-destructive/5 p-6">
          <h2 className="text-lg font-semibold text-destructive">{t("settings.dangerZone")}</h2>
          <p className="mt-1 text-sm text-foreground/80">{t("settings.deleteDesc")}</p>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="mt-4 gap-2">
                <Trash2 className="h-4 w-4" /> {t("settings.deleteAccount")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("settings.deleteConfirmTitle")}</AlertDialogTitle>
                <AlertDialogDescription>{t("settings.deleteConfirmDesc")}</AlertDialogDescription>
              </AlertDialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor="confirm">{t("settings.deleteConfirmType")}</Label>
                <Input
                  id="confirm"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setConfirmText("")}>
                  {t("addjob.cancel")}
                </AlertDialogCancel>
                <AlertDialogAction
                  disabled={confirmText !== "DELETE"}
                  onClick={onDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {t("settings.deletePermanently")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>

        <div className="mt-8 flex justify-center gap-6 text-xs text-muted-foreground">
          <Link to="/privacy" className="hover:text-foreground">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-foreground">
            Terms
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
