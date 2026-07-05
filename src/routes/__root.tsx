import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { I18nProvider } from "@/lib/i18n";
import { AuthProvider } from "@/lib/auth";
import { JobsProvider } from "@/lib/jobs";
import { ThreadsProvider } from "@/lib/threads";
import { FeedbackProvider } from "@/lib/feedback";
import { Toaster } from "@/components/ui/sonner";
import { TourProvider } from "@/components/TourProvider";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">Page not found</p>
        <a
          href="/"
          className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          Go home
        </a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "frankeApply - Land your next job in Germany" },
      {
        name: "description",
        content:
          "At frankeApply, we aim to bring clarity and strategy to the application process. Instead of juggling spreadsheets, job boards, and scattered applications, users can track everything in one place, analyze their CV with ATS-based insights, and understand how well they match each role.\n\nThe AI powered platform combines job tracking, AI resume evaluation, and salary insights tailored to the German market, helping candidates move from blind applications to data-driven decisions. By bridging the gap between intelligent AI assistance and intuitive productivity tools, we empower candidates to manage their career pipeline efficiently, stay organized, and land their dream roles faster.",
      },
      { property: "og:title", content: "frankeApply - Land your next job in Germany" },
      {
        property: "og:description",
        content:
          "At frankeApply, we aim to bring clarity and strategy to the application process. Instead of juggling spreadsheets, job boards, and scattered applications, users can track everything in one place, analyze their CV with ATS-based insights, and understand how well they match each role.\n\nThe AI powered platform combines job tracking, AI resume evaluation, and salary insights tailored to the German market, helping candidates move from blind applications to data-driven decisions. By bridging the gap between intelligent AI assistance and intuitive productivity tools, we empower candidates to manage their career pipeline efficiently, stay organized, and land their dream roles faster.",
      },
      { name: "twitter:title", content: "frankeApply - Land your next job in Germany" },
      {
        name: "twitter:description",
        content:
          "At frankeApply, we aim to bring clarity and strategy to the application process. Instead of juggling spreadsheets, job boards, and scattered applications, users can track everything in one place, analyze their CV with ATS-based insights, and understand how well they match each role.\n\nThe AI powered platform combines job tracking, AI resume evaluation, and salary insights tailored to the German market, helping candidates move from blind applications to data-driven decisions. By bridging the gap between intelligent AI assistance and intuitive productivity tools, we empower candidates to manage their career pipeline efficiently, stay organized, and land their dream roles faster.",
      },
      {
        property: "og:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/9fc89d49-e832-460d-be43-6afc88b05162",
      },
      {
        name: "twitter:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/9fc89d49-e832-460d-be43-6afc88b05162",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
      { name: "google-site-verification", content: "J5akqDSp_7JK4dP3MtXBEqkemPv16kG0IApmPKfCLP8" },
      { name: "impact-site-verification", content: "5f40b858-7469-43e0-b49e-f999c0eeb26a" },
    ],
    links: [
      { rel: "canonical", href: "https://frankeapply.com" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
      },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "frankeApply",
          url: "https://frankeapply.com",
          description:
            "At frankeApply, we aim to bring clarity and strategy to the application process. Instead of juggling spreadsheets, job boards, and scattered applications, users can track everything in one place, analyze their CV with ATS-based insights, and understand how well they match each role.\n\nThe AI powered platform combines job tracking, AI resume evaluation, and salary insights tailored to the German market, helping candidates move from blind applications to data-driven decisions. By bridging the gap between intelligent AI assistance and intuitive productivity tools, we empower candidates to manage their career pipeline efficiently, stay organized, and land their dream roles faster.",
          applicationCategory: "UtilitiesApplication",
        }),
      },
      {
        children: `(function(i,m,p,a,c,t){c.ire_o=p;c[p]=c[p]||function(){(c[p].a=c[p].a||[]).push(arguments)};t=a.createElement(m);var z=a.getElementsByTagName(m)[0];t.async=1;t.src=i;z.parentNode.insertBefore(t,z)})('https://utt.impactcdn.com/P-A7439491-760b-4489-a0d5-13437b1d36c41.js','script','impactStat',document,window);impactStat('transformLinks');impactStat('trackImpression');`,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AuthProvider>
          <JobsProvider>
            <ThreadsProvider>
              <FeedbackProvider>
                <TourProvider>
                  <Outlet />
                  <Toaster />
                  <CookieConsentBanner />
                </TourProvider>
              </FeedbackProvider>
            </ThreadsProvider>
          </JobsProvider>
        </AuthProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
