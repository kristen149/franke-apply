import { type ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, Sparkles, Settings, LogOut, Lock, Menu } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useJobs, FREE_LIMIT } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";
import { Logo } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { PaymentTestModeBanner } from "./PaymentTestModeBanner";


export function AppShell({ children }: { children: ReactNode }) {
  const { user, ready, logout } = useAuth();
  const { jobs } = useJobs();
  const { t } = useI18n();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (ready && !user) navigate({ to: "/auth", replace: true });
  }, [ready, user, navigate]);

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const nav = [
    { to: "/", icon: LayoutGrid, label: t("nav.dashboard") },
    { to: "/workstation", icon: Sparkles, label: t("nav.workstation") },
    { to: "/settings", icon: Settings, label: t("nav.settings") },
  ];

  const used = Math.min(jobs.length, FREE_LIMIT);
  const isFree = user.plan === "free";

  const SidebarContent = ({ onNavigate }: { onNavigate?: () => void }) => (
    <>
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link to="/" onClick={onNavigate} aria-label="Dashboard">
          <Logo className="h-7 w-auto" />
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col">
        <nav className="space-y-1 px-3 py-2">
          {nav.map(({ to, icon: Icon, label }) => {
            const active = pathname === to || (to !== "/" && pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                onClick={onNavigate}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-soft text-primary"
                    : "text-foreground/70 hover:bg-secondary hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </nav>

        {isFree && (
          <div className="mx-3 mb-3 mt-auto rounded-xl border bg-primary-soft/50 p-3 shrink-0">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-foreground/80">
              <Lock className="h-3.5 w-3.5 text-primary" />
              {t("usage.title")}
            </div>
            <div className="text-sm font-semibold text-foreground">
              {t("usage.slots", { used, total: FREE_LIMIT })}
            </div>
            <Progress value={(used / FREE_LIMIT) * 100} className="mt-2 h-1.5" />
            <Button
              size="sm"
              className="mt-3 w-full bg-primary text-primary-foreground hover:bg-primary-hover"
              onClick={() => { onNavigate?.(); navigate({ to: "/settings" }); }}
            >
              {t("usage.upgrade")}
            </Button>
          </div>
        )}
      </div>

      <div className="shrink-0 border-t p-3">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary text-primary-foreground text-sm">
              {user.fullName.slice(0, 1).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{user.fullName}</div>
            <div className="truncate text-xs text-muted-foreground">{user.email}</div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 w-full justify-start gap-2 text-muted-foreground"
          onClick={() => {
            onNavigate?.();
            logout();
            navigate({ to: "/auth" });
          }}
        >
          <LogOut className="h-4 w-4" />
          {t("nav.logout")}
        </Button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen w-full flex-col bg-surface overflow-hidden">
      <PaymentTestModeBanner />
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
          <SidebarContent />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-4 md:px-6">
            <div className="flex items-center gap-2 md:hidden">
              <MobileMenu>
                <SidebarContent />
              </MobileMenu>
              <Link to="/" aria-label="Dashboard"><Logo className="h-6 w-auto" /></Link>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <LangSwitcher />
            </div>
          </header>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}

function MobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-72 flex-col p-0">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div onClick={() => setOpen(false)} className="flex h-full flex-col">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}

