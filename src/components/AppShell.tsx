import { type ReactNode, useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutGrid,
  Sparkles,
  Settings,
  LogOut,
  Lock,
  Menu,
  Users,
  Bell,
  LifeBuoy,
  Gift,
  MousePointerClick,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { ATS_FREE_LIMIT } from "@/lib/jobs";
import { useI18n } from "@/lib/i18n";
import { useThreads } from "@/lib/threads";
import { Logo } from "./Logo";
import { LangSwitcher } from "./LangSwitcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, ready, logout } = useAuth();
  const { t, lang } = useI18n();
  const { notifications, markNotificationsRead } = useThreads();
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
    { to: "/1ClickApply", icon: MousePointerClick, label: "1ClickApply" },
    { to: "/community", icon: Users, label: t("nav.community") },
    { to: "/referrals", icon: Gift, label: t("nav.referrals") },
    { to: "/support", icon: LifeBuoy, label: "Support & Feedback" },
    { to: "/settings", icon: Settings, label: t("nav.settings") },
  ];

  const isFree = user.plan === "free";
  const atsUsed = user ? parseInt(localStorage.getItem(`fa.ats_count.${user.id}`) ?? "0", 10) : 0;
  const refBonus = user
    ? parseInt(localStorage.getItem(`fa.ref_credits.${user.id}`) ?? "0", 10)
    : 0;
  const commBonus = user ? (localStorage.getItem(`fa.has_comm.${user.id}`) === "true" ? 1 : 0) : 0;
  const totalFreeSlots = ATS_FREE_LIMIT + refBonus + commBonus;

  const totalTrialDays = 7 + refBonus * 3 + commBonus;
  const trialDaysRemaining = user?.createdAt
    ? Math.max(
        0,
        totalTrialDays -
          (new Date().getTime() - new Date(user.createdAt).getTime()) / (1000 * 60 * 60 * 24),
      )
    : 0;

  const userNotifications = notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const unreadCount = userNotifications.filter((n) => !n.isRead).length;

  const SidebarContent = ({
    onNavigate,
    isMobile,
  }: {
    onNavigate?: () => void;
    isMobile?: boolean;
  }) => {
    const textClass = !isMobile
      ? "w-0 overflow-hidden opacity-0 group-hover:w-auto group-hover:opacity-100 transition-all duration-300"
      : "";
    return (
      <>
        <div
          className={`flex h-16 shrink-0 items-center transition-all duration-300 ${isMobile ? "px-5" : "px-0 group-hover:px-5 justify-center group-hover:justify-start"}`}
        >
          <Link
            to="/"
            onClick={onNavigate}
            aria-label="Dashboard"
            className={`flex items-center overflow-hidden w-full ${isMobile ? "gap-2" : "justify-center group-hover:justify-start gap-0 group-hover:gap-2"}`}
          >
            {!isMobile ? (
              <>
                <img
                  src="/favicon.ico"
                  alt="Logo"
                  className="w-8 h-8 shrink-0 group-hover:hidden"
                />
                <Logo className="h-7 w-auto hidden group-hover:block shrink-0" />
              </>
            ) : (
              <Logo className="h-7 w-auto shrink-0" />
            )}
          </Link>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col overflow-x-hidden">
          <nav className={`px-3 ${isMobile ? "space-y-0.5 py-1.5" : "space-y-1 py-2"}`}>
            {nav.map(({ to, icon: Icon, label }) => {
              const active = pathname === to || (to !== "/" && pathname.startsWith(to));
              const tourAttr = to === "/community" ? { "data-tour": "community-nav" } : {};
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={onNavigate}
                  {...tourAttr}
                  className={`flex items-center rounded-lg text-sm font-medium transition-colors ${isMobile ? "py-2 px-3 gap-2.5" : "py-2.5 px-0 justify-center group-hover:justify-start group-hover:px-3 gap-0 group-hover:gap-3"} ${
                    active
                      ? "bg-primary-soft text-primary"
                      : "text-foreground/70 hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className={`whitespace-nowrap ${textClass}`}>{label}</span>
                </Link>
              );
            })}
          </nav>

          {isFree && (
            <div
              className={`mt-auto rounded-xl shrink-0 transition-all duration-300 ${isMobile ? "mx-3 mb-2 p-2.5 border border-border bg-primary-soft/50" : "mx-0 mb-4 p-0 group-hover:p-3 group-hover:mx-3 group-hover:mb-3 border border-transparent group-hover:border-border bg-transparent group-hover:bg-primary-soft/50"}`}
            >
              <div
                className={`flex items-center text-xs font-medium text-foreground/80 ${isMobile ? "mb-1 gap-1.5" : "justify-center group-hover:justify-start group-hover:mb-1 group-hover:gap-1.5"}`}
              >
                <Lock className="h-5 w-5 shrink-0 text-primary" />
                <span className={`whitespace-nowrap ${textClass}`}>{t("usage.title")}</span>
              </div>
              <div
                className={`overflow-hidden transition-all duration-300 ${!isMobile ? "max-h-0 opacity-0 group-hover:max-h-40 group-hover:opacity-100" : ""}`}
              >
                <div className="text-sm font-semibold text-foreground whitespace-nowrap mt-1">
                  {trialDaysRemaining > 0
                    ? t("usage.slots", { days: Math.ceil(trialDaysRemaining) })
                    : (lang === "DE" ? "Testphase abgelaufen" : "Trial Expired")}
                </div>
                <Progress
                  value={totalTrialDays > 0 ? (trialDaysRemaining / totalTrialDays) * 100 : 0}
                  className="mt-2 h-1.5"
                />
                <Button
                  size="sm"
                  className="mt-3 w-full bg-primary text-primary-foreground hover:bg-primary-hover whitespace-nowrap"
                  onClick={() => {
                    onNavigate?.();
                    navigate({ to: "/settings" });
                  }}
                >
                  {t("usage.upgrade")}
                </Button>
              </div>
            </div>
          )}
        </div>

        <div
          className={`shrink-0 border-t overflow-hidden transition-all duration-300 ${isMobile ? "p-2.5" : "p-0 py-2 group-hover:p-3"}`}
        >
          <div
            className={`flex items-center rounded-lg ${isMobile ? "gap-3 p-2" : "justify-center group-hover:justify-start gap-0 group-hover:gap-3 px-0 group-hover:px-2 py-2 group-hover:py-2"}`}
          >
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                {user.fullName.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div
              className={`min-w-0 ${isMobile ? "flex-1" : "flex-none group-hover:flex-1"} ${textClass}`}
            >
              <div className="truncate text-sm font-medium">{user.fullName}</div>
              <div className="truncate text-xs text-muted-foreground">{user.email}</div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className={`w-full justify-center group-hover:justify-start gap-0 group-hover:gap-2 text-muted-foreground ${isMobile ? "mt-1 gap-2 justify-start" : "mt-0 opacity-0 h-0 px-0 group-hover:px-3 group-hover:h-9 group-hover:mt-1 group-hover:opacity-100 transition-all duration-300"} overflow-hidden`}
            onClick={() => {
              onNavigate?.();
              logout();
              navigate({ to: "/auth" });
            }}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">{t("nav.logout")}</span>
          </Button>
        </div>
      </>
    );
  };

  return (
    <div className="flex h-screen w-full flex-col bg-surface overflow-hidden">
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <aside
          data-tour="sidebar"
          className="group hidden w-16 hover:w-64 shrink-0 flex-col border-r border-border bg-card md:flex transition-all duration-300 ease-in-out z-20"
        >
          <SidebarContent />
        </aside>

        <div data-tour="scroll-container" className="flex min-w-0 flex-1 flex-col overflow-y-auto">
          <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-1.5 border-b border-border bg-card px-2.5 sm:px-4 md:px-6">
            <div className="flex items-center gap-1.5 md:hidden">
              <MobileMenu>
                <SidebarContent isMobile={true} />
              </MobileMenu>
              <Link to="/" aria-label="Dashboard">
                <Logo className="h-5 sm:h-6 w-auto" />
              </Link>
            </div>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
              <Popover
                onOpenChange={(open) => {
                  if (open) markNotificationsRead();
                }}
              >
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 flex h-2 w-2 rounded-full bg-destructive" />
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 p-0">
                  <div className="p-3 border-b border-border font-semibold text-sm">
                    Notifications
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {userNotifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        No new notifications
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        {userNotifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              window.location.href = `/community?postId=${n.postId}`;
                            }}
                            className={`p-3 text-sm border-b border-border hover:bg-secondary cursor-pointer transition-colors ${!n.isRead ? "bg-primary/5" : ""}`}
                          >
                            <div className="font-medium">{n.message}</div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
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
        <Button data-tour="sidebar-trigger" variant="ghost" size="icon" aria-label="Open menu">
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
