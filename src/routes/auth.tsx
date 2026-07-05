import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Sparkles,
  ShieldCheck,
  Trophy,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  CheckCircle2,
  Star,
  TrendingUp,
  FileText,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { generateMeta } from "@/lib/seo";
import { Logo } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () =>
    generateMeta({
      title: "frankeApply – Sign in / Register",
      description: "Sign in or create your frankeApply account.",
      url: "https://frankeapply.com/auth",
      image: "https://frankeapply.com/og-image.png",
    }),
  component: AuthPage,
});

function AuthPage() {
  const { user, login, signup, loginWithGoogle } = useAuth();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signup" | "login">("signup");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    terms: false,
  });
  const [refCode, setRefCode] = useState("");

  useEffect(() => {
    if (user) navigate({ to: "/" });
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("ref");
      if (p) setRefCode(p);
    }
  }, [user, navigate]);

  const handleGoogle = async () => {
    try {
      await loginWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) return;

    if (tab === "signup") {
      if (form.password !== form.confirm) {
        toast.error(lang === "DE" ? "Passwörter stimmen nicht überein" : "Passwords do not match");
        return;
      }
      if (!form.terms) {
        toast.error(
          lang === "DE"
            ? "Bitte akzeptieren Sie die Nutzungsbedingungen"
            : "Please accept the terms to continue",
        );
        return;
      }
    }

    setLoading(true);
    try {
      if (tab === "login") {
        await login(form.email, form.password);
        navigate({ to: "/" });
      } else {
        await signup(form.email, form.password, form.name, refCode);
        toast.success(
          lang === "DE"
            ? "Konto erstellt! Bitte überprüfen Sie Ihre E-Mails zur Bestätigung."
            : "Account created! Check your email to confirm before logging in.",
        );
        setTab("login");
        setForm((f) => ({ ...f, password: "", confirm: "" }));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid h-screen overflow-y-auto lg:overflow-hidden lg:grid-cols-12 bg-background font-sans selection:bg-primary selection:text-white">
      {/* Left Feature & Proof Showcase Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary via-[#e8751a] to-amber-600 p-6 xl:p-10 text-white lg:flex lg:col-span-5">
        {/* Ambient Glowing Orbs */}
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-white/15 blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute -bottom-20 -left-20 h-96 w-96 rounded-full bg-black/20 blur-3xl pointer-events-none" />

        {/* Top Header Navigation */}
        <div className="relative z-10 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 hover:scale-105 shadow-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {lang === "DE" ? "Zurück zur Startseite" : "Back to Website"}
          </Link>
        </div>

        {/* Central Brand Narrative */}
        <div className="relative z-10 my-auto py-4 space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md shadow-xs">
            {lang === "DE" ? "Karriere-Plattform Deutschland" : "German Career Engine"}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl xl:text-4xl leading-[1.15]">
            {t("auth.heroTitle")}
          </h1>
          <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-normal max-w-lg">
            {t("auth.heroSub")}
          </p>

          {/* Interactive Live Product Feature Cards */}
          <div className="grid grid-cols-1 gap-2.5 pt-1">
            {/* Widget 1: ATS Engine */}
            <div className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md shadow-soft transition-all hover:bg-white/15">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-white/20 p-1.5 text-white">
                  <Trophy className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {lang === "DE" ? "ATS Match Engine" : "Live ATS Keyword Scoring"}
                  </p>
                  <p className="text-[10px] text-white/80">
                    {lang === "DE"
                      ? "Automatische Optimierung für Personal-Filter"
                      : "Instant keyword matching & skill gap detection"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white border border-white/30 whitespace-nowrap">
                94% Match
              </span>
            </div>

            {/* Widget 2: DIN 5008 */}
            <div className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md shadow-soft transition-all hover:bg-white/15">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-white/20 p-1.5 text-white">
                  <FileText className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {lang === "DE" ? "DIN 5008 Standard" : "DIN 5008 Standard Layouts"}
                  </p>
                  <p className="text-[10px] text-white/80">
                    {lang === "DE"
                      ? "Formelle Ränder, Empfängerfeld & Betreff"
                      : "Official German commercial letter formatting"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white border border-white/30 whitespace-nowrap">
                Verified
              </span>
            </div>

            {/* Widget 3: Salary Signals */}
            <div className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 p-3 backdrop-blur-md shadow-soft transition-all hover:bg-white/15">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-white/20 p-1.5 text-white">
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {lang === "DE" ? "Arbeitsmarkt Gehaltsdaten" : "Real-Time Salary Insights"}
                  </p>
                  <p className="text-[10px] text-white/80">
                    {lang === "DE"
                      ? "Entgeltatlas-Signale für Verhandlungen"
                      : "Official Entgeltatlas labor benchmarks"}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold text-white border border-white/30 whitespace-nowrap">
                Median based
              </span>
            </div>
          </div>
        </div>

        {/* Verified User Testimonial Card */}
        <div className="relative z-10 rounded-2xl border border-white/25 bg-white/10 p-4 backdrop-blur-xl shadow-xl">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1 text-amber-300">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-3 w-3 fill-current" />
              ))}
            </div>
          </div>
          <p className="text-[11px] leading-relaxed italic text-white/95 line-clamp-3">
            {t("auth.testimonial")}
          </p>
          <div className="mt-2.5 flex items-center justify-between border-t border-white/15 pt-2 text-[10px]">
            <span className="font-bold text-white">Mohammad Rahman</span>
            <span className="text-white/80 font-medium">Machine Learning Engineer</span>
          </div>
        </div>
      </div>

      {/* Right Form Container Panel */}
      <div className="flex flex-col justify-between lg:col-span-7 bg-card/40 h-full overflow-y-auto lg:overflow-hidden">
        {/* Top Header Navbar */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-border/50 bg-card/80 backdrop-blur-md shrink-0 gap-4">
          <div className="flex-1 lg:hidden">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-all hover:translate-x-[-2px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">{lang === "DE" ? "Startseite" : "Home"}</span>
            </Link>
          </div>
          <div className="flex-none lg:flex-1 flex justify-center lg:justify-start">
            <Logo className="h-7 sm:h-8 w-auto" />
          </div>
          <div className="flex-1 flex justify-end">
            <LangSwitcher />
          </div>
        </div>

        {/* Form Main Area */}
        <div className="flex flex-1 items-center justify-center p-4 sm:p-6 my-auto">
          <div className="w-full max-w-[540px] space-y-4">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                {tab === "signup"
                  ? lang === "DE"
                    ? "Erstellen Sie Ihr Konto"
                    : "Get Started Free"
                  : lang === "DE"
                    ? "Willkommen zurück"
                    : "Welcome Back"}
              </h2>
              <p className="text-xs sm:text-sm md:text-base text-muted-foreground whitespace-nowrap w-full text-center tracking-tight">
                {tab === "signup"
                  ? lang === "DE"
                    ? "Optimieren Sie Ihre Bewerbungen für den deutschen Arbeitsmarkt."
                    : "Optimize your application for the German job market."
                  : lang === "DE"
                    ? "Melden Sie sich an, um auf Ihre Werkstatt und Bewerbungen zuzugreifen."
                    : "Sign in to manage your applications and career workstation."}
              </p>
            </div>

            {/* Auth Tab Controls */}
            <Tabs
              value={tab}
              onValueChange={(v) => setTab(v as "signup" | "login")}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-2 p-1 bg-muted/60 rounded-xl border border-border/40">
                <TabsTrigger
                  value="signup"
                  className="rounded-lg py-1.5 text-xs sm:text-sm font-bold transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
                >
                  {t("auth.tab.signup")}
                </TabsTrigger>
                <TabsTrigger
                  value="login"
                  className="rounded-lg py-1.5 text-xs sm:text-sm font-bold transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
                >
                  {t("auth.tab.login")}
                </TabsTrigger>
              </TabsList>

              {/* REGISTER TAB FORM */}
              <TabsContent value="signup" className="mt-4 animate-in fade-in duration-200">
                <form onSubmit={submit} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold text-foreground">
                      {t("auth.fullname")}
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Your Full Name"
                        className="pl-10 h-11 text-sm sm:text-base bg-background border-border/80 focus:border-primary shadow-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold text-foreground">
                      {t("auth.email")}
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="name@example.de"
                        className="pl-10 h-11 text-sm sm:text-base bg-background border-border/80 focus:border-primary shadow-xs"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label className="text-xs sm:text-sm font-semibold text-foreground">
                        {t("auth.password")}
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          className="pl-10 pr-9 h-11 text-sm sm:text-base bg-background border-border/80 focus:border-primary shadow-xs"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs sm:text-sm font-semibold text-foreground">
                        {t("auth.confirm")}
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type={showPassword ? "text" : "password"}
                          value={form.confirm}
                          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                          className="pl-10 h-11 text-sm sm:text-base bg-background border-border/80 focus:border-primary shadow-xs"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 pt-0.5">
                    <Checkbox
                      id="terms"
                      checked={form.terms}
                      onCheckedChange={(v) => setForm({ ...form, terms: Boolean(v) })}
                      className="mt-0.5"
                    />
                    <Label
                      htmlFor="terms"
                      className="text-xs leading-relaxed text-muted-foreground font-normal cursor-pointer"
                    >
                      {t("auth.terms")}{" "}
                      <Link
                        to="/terms"
                        target="_blank"
                        className="text-primary hover:underline font-semibold"
                      >
                        Terms
                      </Link>
                      {" & "}
                      <Link
                        to="/privacy"
                        target="_blank"
                        className="text-primary hover:underline font-semibold"
                      >
                        Privacy
                      </Link>
                    </Label>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary-hover shadow-md font-bold text-sm sm:text-base transition-all hover:scale-[1.01]"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.signup")}
                  </Button>

                  <Divider text={t("auth.or")} />

                  <GoogleButton
                    onClick={handleGoogle}
                    disabled={loading}
                    label={t("auth.google")}
                  />
                </form>
              </TabsContent>

              {/* LOGIN TAB FORM */}
              <TabsContent value="login" className="mt-4 animate-in fade-in duration-200">
                <form onSubmit={submit} className="space-y-3.5">
                  <div className="space-y-1">
                    <Label className="text-xs sm:text-sm font-semibold text-foreground">
                      {t("auth.email")}
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="name@example.de"
                        className="pl-10 h-11 text-sm sm:text-base bg-background border-border/80 focus:border-primary shadow-xs"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs sm:text-sm font-semibold text-foreground">
                        {t("auth.password")}
                      </Label>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="pl-10 pr-9 h-11 text-sm sm:text-base bg-background border-border/80 focus:border-primary shadow-xs"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary-hover shadow-md font-bold text-sm sm:text-base transition-all hover:scale-[1.01]"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.login")}
                  </Button>

                  <Divider text={t("auth.or")} />

                  <GoogleButton
                    onClick={handleGoogle}
                    disabled={loading}
                    label={t("auth.google")}
                  />
                </form>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Trust Footer Bar */}
        <div className="p-3 text-center border-t border-border/50 bg-card/80 text-xs text-muted-foreground flex flex-wrap items-center justify-center gap-2.5 font-medium shrink-0">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> 256-bit SSL Encrypted
          </span>
          <span className="hidden sm:inline">•</span>
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" /> GDPR Compliant (EU Hosted)
          </span>
        </div>
      </div>
    </div>
  );
}

function Divider({ text }: { text: string }) {
  return (
    <div className="relative my-4 text-center">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border/60" />
      </div>
      <span className="relative bg-card px-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground">
        {text}
      </span>
    </div>
  );
}

function GoogleButton({
  onClick,
  disabled,
  label,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={disabled}
      className="w-full h-11 gap-2.5 text-xs sm:text-sm font-semibold border-border/80 bg-background hover:bg-accent hover:text-accent-foreground shadow-xs transition-all hover:scale-[1.01]"
    >
      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
        />
      </svg>
      {label}
    </Button>
  );
}
