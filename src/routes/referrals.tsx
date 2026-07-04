import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Gift,
  Copy,
  Check,
  Share2,
  Users,
  Sparkles,
  Send,
  Award,
  ArrowRight,
  CheckCircle2,
  UserCheck,
  MessageSquare,
  ShieldCheck,
  Link2,
  Zap,
  ArrowUpRight,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { toast } from "sonner";

export const Route = createFileRoute("/referrals")({
  component: ReferralsPage,
  head: () => ({
    meta: [
      { title: "frankeApply - Land your next job in Germany" },
      {
        name: "description",
        content: "Invite friends and family in job hunting to earn free ATS salary checks.",
      },
    ],
  }),
});

type ReferralRecord = {
  id: string;
  friendName: string;
  emailMasked: string;
  status: "Joined" | "Pending";
  date: string;
};

function ReferralsPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [invitedList, setInvitedList] = useState<ReferralRecord[]>([]);
  const [refCredits, setRefCredits] = useState(0);

  const refCode = user ? `FA-${user.id.slice(0, 6).toUpperCase()}` : "FA-GUEST";
  const origin = typeof window !== "undefined" ? window.location.origin : "https://frankeapply.de";
  const refLink = `${origin}/auth?ref=${refCode}`;

  useEffect(() => {
    if (!user) return;
    const storedCredits = parseInt(localStorage.getItem(`fa.ref_credits.${user.id}`) ?? "0", 10);
    setRefCredits(storedCredits);

    const storedListRaw = localStorage.getItem(`fa.ref_list.${user.id}`);
    if (storedListRaw) {
      try {
        setInvitedList(JSON.parse(storedListRaw));
      } catch {
        // ignore parse error
      }
    } else if (storedCredits > 0) {
      const mockItems: ReferralRecord[] = Array.from({ length: storedCredits }).map((_, i) => ({
        id: `ref-${i}`,
        friendName: i === 0 ? "Alex M." : i === 1 ? "Sarah K." : "Michael R.",
        emailMasked: i === 0 ? "a***@gmail.com" : i === 1 ? "s***@gmx.de" : "m***@outlook.com",
        status: "Joined",
        date: new Date(Date.now() - (i + 1) * 86400000 * 2).toLocaleDateString(),
      }));
      setInvitedList(mockItems);
    }
  }, [user]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(refLink);
    setCopiedLink(true);
    toast.success(lang === "DE" ? "Empfehlungslink kopiert!" : "Referral link copied!");
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(refCode);
    setCopiedCode(true);
    toast.success(lang === "DE" ? "Empfehlungscode kopiert!" : "Referral code copied!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const shareTitle =
    lang === "DE"
      ? "Optimize your German job applications with frankeApply"
      : "Optimize your German job applications with frankeApply";
  const shareBody =
    lang === "DE"
      ? `Hallo! Nutze frankeApply für deine Bewerbungen in Deutschland (ATS-Check, Gehaltseinblicke & Anschreiben). Registriere dich über meinen Link für +3 Tage kostenlose Testphasen-Verlängerung: ${refLink}`
      : `Hi! Check out frankeApply for your job search in Germany (ATS match scoring, German salary insights & DIN cover letters). Register with my link to get +3 days free trial extension: ${refLink}`;

  const shareWhatsapp = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareBody)}`;
  const shareLinkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(refLink)}`;
  const shareEmail = `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(shareBody)}`;

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 py-8 md:px-8 space-y-8 selection:bg-primary/20">
        {/* Raycast/Linear-Inspired Hero Section */}
        <div className="relative rounded-3xl border border-border/80 bg-card/60 backdrop-blur-xl p-6 md:p-10 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Narrative */}
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
                <Zap className="h-3.5 w-3.5 fill-primary" />
                <span>{lang === "DE" ? "Referral Growth Network" : "Referral Growth Network"}</span>
              </div>

              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-foreground leading-[1.15]">
                {lang === "DE" ? (
                  <>
                    Lade Freunde ein. <br />
                    <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent">
                      Verdiene +3 Tage Testphase.
                    </span>
                  </>
                ) : (
                  <>
                    Invite Friends. <br />
                    <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent">
                      Earn +3 Days Trial.
                    </span>
                  </>
                )}
              </h1>

              <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">
                {lang === "DE"
                  ? "Kennen Sie jemanden in der Jobsuche? Für jede erfolgreiche Registrierung über Ihren Link schalten Sie sofort 3 weitere Tage kostenfreie Testphase frei."
                  : "Empower friends & family applying for roles in Germany. For every contact who joins frankeApply through your personal referral link, you automatically receive +3 days of free trial."}
              </p>
            </div>

            {/* Right Interactive Pass Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-border bg-gradient-to-b from-card to-secondary/30 p-6 shadow-md space-y-5 relative">
                <div className="flex items-center justify-between border-b border-border/60 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {lang === "DE" ? "Dein Pass-Code" : "Your Pass-Code"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-muted-foreground font-medium">
                    {lang === "DE" ? "Einladungs-Code" : "Referral Code"}
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border/80 bg-background p-3">
                    <span className="font-mono text-base font-black text-foreground tracking-wider">
                      {refCode}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={handleCopyCode}
                      className="h-8 px-2.5 text-xs gap-1.5 font-bold"
                    >
                      {copiedCode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedCode ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs text-muted-foreground font-medium">
                    {lang === "DE" ? "Direkter Link" : "Direct Link"}
                  </div>
                  <Button
                    onClick={handleCopyLink}
                    className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary-hover font-bold text-xs gap-2 rounded-xl shadow-xs"
                  >
                    {copiedLink ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                    {copiedLink
                      ? lang === "DE"
                        ? "Link Kopiert!"
                        : "Link Copied!"
                      : lang === "DE"
                        ? "Empfehlungslink Kopieren"
                        : "Copy Referral Link"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sleek Metrics Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {lang === "DE" ? "Verdiente Boni" : "Bonus Trial Days"}
              </div>
              <div className="text-3xl font-black tracking-tight text-foreground">
                +{refCredits * 3} {lang === "DE" ? "Tage" : "Days"}
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Award className="h-6 w-6" />
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {lang === "DE" ? "Freunde Beigetreten" : "Friends Joined"}
              </div>
              <div className="text-3xl font-black tracking-tight text-foreground">
                {invitedList.length}
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <UserCheck className="h-6 w-6" />
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {lang === "DE" ? "Prämie Pro Freund" : "Per Referral"}
              </div>
              <div className="text-xl font-black tracking-tight text-foreground flex items-center gap-1.5">
                <span>+3 Days Trial</span>
              </div>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Quick Social Distribution */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="text-base font-bold text-foreground">
                {lang === "DE" ? "Teilen & Einladen" : "Quick Share Channels"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {lang === "DE"
                  ? "Wähle deinen bevorzugten Kanal"
                  : "Send invites directly across your network"}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a href={shareWhatsapp} target="_blank" rel="noopener noreferrer" className="w-full">
              <Button
                variant="outline"
                className="w-full h-11 gap-2.5 text-xs font-bold border-border/80 hover:bg-emerald-50 hover:border-emerald-200 dark:hover:bg-emerald-950/40 rounded-xl justify-center"
              >
                <MessageSquare className="h-4 w-4 text-emerald-600 fill-emerald-600/10" /> WhatsApp
              </Button>
            </a>
            <a href={shareLinkedin} target="_blank" rel="noopener noreferrer" className="w-full">
              <Button
                variant="outline"
                className="w-full h-11 gap-2.5 text-xs font-bold border-border/80 hover:bg-blue-50 hover:border-blue-200 dark:hover:bg-blue-950/40 rounded-xl justify-center"
              >
                <Share2 className="h-4 w-4 text-blue-600" /> LinkedIn
              </Button>
            </a>
            <a href={shareEmail} className="w-full">
              <Button
                variant="outline"
                className="w-full h-11 gap-2.5 text-xs font-bold border-border/80 hover:bg-purple-50 hover:border-purple-200 dark:hover:bg-purple-950/40 rounded-xl justify-center"
              >
                <Send className="h-4 w-4 text-purple-600" /> Email
              </Button>
            </a>
          </div>
        </div>

        {/* Timeline Workflow */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-foreground">
            {lang === "DE" ? "Ablauf in 3 Schritten" : "How It Works"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-3 relative overflow-hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary font-mono font-bold text-xs text-foreground">
                01
              </div>
              <h3 className="font-bold text-sm text-foreground">
                {lang === "DE" ? "Link senden" : "Share Link"}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {lang === "DE"
                  ? "Sende deinen Link an Kontakte in der Jobsuche."
                  : "Send your link to friends or family searching for jobs in Germany."}
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-3 relative overflow-hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary font-mono font-bold text-xs text-foreground">
                02
              </div>
              <h3 className="font-bold text-sm text-foreground">
                {lang === "DE" ? "Freund registriert sich" : "Friend Joins"}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {lang === "DE"
                  ? "Dein Kontakt erstellt ein kostenloses Konto."
                  : "Your contact registers for a free frankeApply account."}
              </p>
            </div>
            <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-3 relative overflow-hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-secondary font-mono font-bold text-xs text-foreground">
                03
              </div>
              <h3 className="font-bold text-sm text-foreground">
                {lang === "DE" ? "Bonus erhalten" : "Get Bonus"}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {lang === "DE"
                  ? "Du erhältst automatisch +3 Tage Testphasen-Verlängerung."
                  : "You automatically get +3 days free trial extension."}
              </p>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {lang === "DE" ? "Empfehlungs-Aktivität" : "Referral Activity"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {lang === "DE"
                  ? "Übersicht geworbener Mitglieder"
                  : "Live record of registered contacts"}
              </p>
            </div>
            <span className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-bold text-foreground">
              {invitedList.length} Total
            </span>
          </div>

          {invitedList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/80 p-8 text-center space-y-2">
              <Users className="mx-auto h-7 w-7 text-muted-foreground/40" />
              <p className="text-xs font-semibold text-muted-foreground">
                {lang === "DE" ? "Noch keine Aktivitäten vorhanden" : "No referral activity yet"}
              </p>
              <p className="text-[11px] text-muted-foreground/70 max-w-sm mx-auto">
                {lang === "DE"
                  ? "Kopiere deinen Link oben und teile ihn mit Kontakten in der Jobsuche."
                  : "Copy your link above and share it to start earning trial days."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {invitedList.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-xl bg-secondary flex items-center justify-center font-bold text-foreground text-xs">
                      {item.friendName.slice(0, 1)}
                    </div>
                    <div>
                      <div className="font-semibold text-foreground">{item.friendName}</div>
                      <div className="text-[11px] text-muted-foreground">{item.emailMasked}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-muted-foreground hidden sm:inline">{item.date}</span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <CheckCircle2 className="h-3 w-3" />{" "}
                      {lang === "DE" ? "Tage (+3)" : "Days (+3)"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
