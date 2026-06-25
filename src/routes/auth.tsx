import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Sparkles, ShieldCheck, Trophy } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { Logo } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "frankeApply - Sign in" },
      { name: "description", content: "Sign in or create your frankeApply account." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { user, login, signup, loginWithGoogle } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"signup" | "login">("signup");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", terms: false });

  useEffect(() => {
    if (user) navigate({ to: "/" });
  }, [user, navigate]);

  const handleGoogle = async () => {
    try {
      await loginWithGoogle();
      // Supabase redirects the browser — no further action needed here
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) return;

    if (tab === "signup") {
      if (form.password !== form.confirm) {
        toast.error("Passwords do not match");
        return;
      }
      if (!form.terms) {
        toast.error("Please accept the terms to continue");
        return;
      }
    }

    setLoading(true);
    try {
      if (tab === "login") {
        await login(form.email, form.password);
        navigate({ to: "/" });
      } else {
        await signup(form.email, form.password, form.name);
        toast.success("Account created! Check your email to confirm before logging in.");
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
    <div className="grid min-h-screen md:grid-cols-2">
      {/* Left brand panel */}
      <div className="relative flex flex-col justify-between gap-8 overflow-hidden bg-gradient-to-br from-primary via-[#f08434] to-amber p-6 text-white md:p-10">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-white/10 blur-3xl" />

        <div className="relative">
          <Logo className="h-10 w-auto brightness-0 invert" />
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight">{t("auth.heroTitle")}</h1>
          <p className="mt-4 text-white/90">{t("auth.heroSub")}</p>

          <div className="mt-10 grid grid-cols-1 gap-3">
            <Feature icon={<ShieldCheck className="h-4 w-4" />} text="DIN 5008 compliant output" />
            <Feature icon={<Trophy className="h-4 w-4" />} text="Live ATS keyword matching" />
            <Feature icon={<Sparkles className="h-4 w-4" />} text="Hiring manager discovery" />
          </div>
        </div>

        <div className="relative rounded-2xl bg-white/10 p-5 backdrop-blur-md">
          <p className="text-sm italic text-white/95">{t("auth.testimonial")}</p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col bg-background">
        <div className="flex items-center justify-between p-6">
          <div className="md:hidden" />
          <div className="ml-auto">
            <LangSwitcher />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8">
          <div className="w-full max-w-md">
            <Tabs value={tab} onValueChange={(v) => setTab(v as "signup" | "login")}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="signup">{t("auth.tab.signup")}</TabsTrigger>
                <TabsTrigger value="login">{t("auth.tab.login")}</TabsTrigger>
              </TabsList>

              <TabsContent value="signup" className="mt-6">
                <form onSubmit={submit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>{t("auth.fullname")}</Label>
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Anna Müller" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.email")}</Label>
                    <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="anna@example.de" required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>{t("auth.password")}</Label>
                      <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("auth.confirm")}</Label>
                      <Input type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Checkbox id="terms" checked={form.terms} onCheckedChange={(v) => setForm({ ...form, terms: Boolean(v) })} />
                    <Label htmlFor="terms" className="text-xs leading-relaxed text-muted-foreground">
                      {t("auth.terms")}{" "}
                      <a href="/terms" target="_blank" rel="noreferrer" className="text-primary underline">Terms</a>
                      {" / "}
                      <a href="/privacy" target="_blank" rel="noreferrer" className="text-primary underline">Privacy</a>
                    </Label>
                  </div>
                  <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary-hover">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.signup")}
                  </Button>
                  <Divider text={t("auth.or")} />
                  <GoogleButton onClick={handleGoogle} disabled={loading} label={t("auth.google")} />
                </form>
              </TabsContent>

              <TabsContent value="login" className="mt-6">
                <form onSubmit={submit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label>{t("auth.email")}</Label>
                    <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("auth.password")}</Label>
                    <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary-hover">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : t("auth.login")}
                  </Button>
                  <Divider text={t("auth.or")} />
                  <GoogleButton onClick={handleGoogle} disabled={loading} label={t("auth.google")} />
                </form>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 backdrop-blur">
      <div className="rounded-md bg-white/20 p-1.5">{icon}</div>
      <span className="text-sm font-medium">{text}</span>
    </div>
  );
}

function Divider({ text }: { text: string }) {
  return (
    <div className="relative my-2 text-center">
      <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
      <span className="relative bg-background px-3 text-xs uppercase tracking-wider text-muted-foreground">{text}</span>
    </div>
  );
}

function GoogleButton({ onClick, disabled, label }: { onClick: () => void; disabled: boolean; label: string }) {
  return (
    <Button type="button" variant="outline" onClick={onClick} disabled={disabled} className="w-full gap-2">
      <svg className="h-4 w-4" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
      </svg>
      {label}
    </Button>
  );
}
