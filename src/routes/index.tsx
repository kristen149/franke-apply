import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search, Loader2, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/AppShell";
import { KanbanBoard } from "@/components/KanbanBoard";
import { AddJobDialog } from "@/components/AddJobDialog";
import { JobSearchDialog } from "@/components/JobSearchDialog";
import { PaywallModal } from "@/components/PaywallModal";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { useJobs, FREE_LIMIT } from "@/lib/jobs";

export const Route = createFileRoute("/")({
  component: IndexRoute,
  ssr: false,
});

function IndexRoute() {
  const { user, ready } = useAuth();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  return <DashboardPage />;
}

function DashboardPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { jobs } = useJobs();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [paywall, setPaywall] = useState(false);

  const handleAdd = () => {
    if (user?.plan === "free" && jobs.length >= FREE_LIMIT) setPaywall(true);
    else setOpen(true);
  };

  const handleFind = () => {
    if (user?.plan === "free" && jobs.length >= FREE_LIMIT) setPaywall(true);
    else setSearchOpen(true);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">{t("kanban.title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("kanban.subtitle")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("kanban.search")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 md:w-72"
              />
            </div>
            <Button onClick={handleFind} variant="outline" className="gap-1.5 border-primary/40 text-primary hover:bg-primary/5">
              <Sparkles className="h-4 w-4" />
              {t("kanban.findJob")}
            </Button>
            <Button onClick={handleAdd} className="gap-1.5 bg-primary text-primary-foreground hover:bg-primary-hover">
              <Plus className="h-4 w-4" />
              {t("kanban.add")}
            </Button>
          </div>
        </div>

        <KanbanBoard search={search} />
      </div>

      <AddJobDialog open={open} onOpenChange={setOpen} />
      <JobSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <PaywallModal open={paywall} onOpenChange={setPaywall} />
    </AppShell>
  );
}
