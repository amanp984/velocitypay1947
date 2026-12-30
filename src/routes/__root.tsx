import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { useAppSettings, useAppSettingsLoadState, applyTheme, hydrateSettings, refreshBrandingAssetUrls } from "@/lib/app-settings";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { NaaaviiBottomNav } from "@/components/upi/NaaaviiBottomNav";
import { PurePhoneBottomNav } from "@/components/upi/PurePhoneBottomNav";
import { PhonePeBottomNav } from "@/components/upi/PhonePeInterface";
import { PaytmBottomNav } from "@/components/upi/PaytmInterface";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { Button } from "@/components/ui/button";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error instanceof Error ? error : new Error(String(error)), { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
      },
      { title: "UPI Payments — Simulated Demo" },
      { name: "description", content: "Explore simulated UPI payments, transaction history and account tools." },
      { property: "og:title", content: "UPI Payments — Simulated Demo" },
      { property: "og:description", content: "Explore simulated UPI payments, transaction history and account tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "UPI Payments — Simulated Demo" },
      { name: "twitter:description", content: "Explore simulated UPI payments, transaction history and account tools." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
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
  const settings = useAppSettings();
  const phonePeActive = isPhonePeGloballyActive(settings);
  const paytmActive = isPaytmGloballyActive(settings);
  const settingsLoad = useAppSettingsLoadState();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const phonePeTransactionDetails = pathname.startsWith("/history/") && ((settings.transactionInterface === "phone-pe" && !paytmActive) || phonePeActive);
  const phonePeEdgeToEdge = pathname === "/" || pathname.startsWith("/pay/success/") || pathname.startsWith("/history/");
  const phonePeShellClass = [
    "phone-pe-shell",
    phonePeEdgeToEdge ? "phone-pe-edge-to-edge" : "",
    phonePeTransactionDetails ? "" : "pb-20",
  ].filter(Boolean).join(" ");

  useEffect(() => {
    if (settingsLoad.status !== "ready") return;
    applyTheme(settings);
  }, [settings, settingsLoad.status, pathname]);

  useEffect(() => {
    if (settingsLoad.status !== "ready") return;
    const refresh = () => void refreshBrandingAssetUrls().catch((error: unknown) => {
      console.warn("Could not refresh application branding images", error);
    });
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const interval = window.setInterval(refresh, 3 * 24 * 60 * 60 * 1000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [settingsLoad.status]);

  return (
    <QueryClientProvider client={queryClient}>
      {settingsLoad.status === "ready" ? <>
        <div className={settings.uiPreset === "naaavii" ? "naaavii-shell pb-20" : settings.uiPreset === "pure-phone-style" ? "pure-phone-shell pb-20" : phonePeActive ? phonePeShellClass : paytmActive ? "paytm-shell pb-20" : undefined}>
          <Outlet />
        </div>
        <NaaaviiBottomNav />
        <PurePhoneBottomNav settings={settings} />
        {((settings.transactionInterface === "phone-pe" && !paytmActive) || phonePeActive) && !pathname.startsWith("/history/") && <PhonePeBottomNav settings={settings} />}
        {paytmActive && <PaytmBottomNav settings={settings} />}
      </> : <SettingsGate status={settingsLoad.status} error={settingsLoad.error} settings={settings} />}
      <Toaster />
    </QueryClientProvider>
  );
}

function SettingsGate({ status, error, settings }: { status: "loading" | "error"; error: string; settings: ReturnType<typeof useAppSettings> }) {
  return <main className="app-screen grid min-h-[100dvh] place-items-center bg-background px-5 text-foreground" aria-live="polite">
    <div className="max-w-sm text-center">
      <AppBrandingLockup settings={settings} className="mb-4 rounded-md" />
      <p className="text-base font-semibold">{status === "loading" ? "Loading saved settings…" : "App settings unavailable"}</p>
      {status === "error" && <>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button type="button" onClick={() => void hydrateSettings(true)} className="mt-4">Try again</Button>
      </>}
    </div>
  </main>;
}
