import { Bell, Clock3, House, QrCode, Search } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import type { AppSettings } from "@/lib/app-settings";

const TABS = [
  { to: "/" as const, label: "Home", icon: House },
  { to: "/pay-anyone" as const, label: "Search", icon: Search },
  { to: "/scan" as const, label: "QR / Scan", icon: QrCode },
  { to: "/alerts" as const, label: "Alerts", icon: Bell },
  { to: "/history" as const, label: "History", icon: Clock3 },
];

export function PurePhoneBottomNav({
  settings,
  previewMode = false,
}: {
  settings: AppSettings;
  previewMode?: boolean;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  if (
    settings.uiPreset !== "pure-phone-style" ||
    (!previewMode && (pathname.startsWith("/admin") || (pathname.startsWith("/pay/") && !pathname.startsWith("/pay/success/"))))
  ) return null;

  return (
    <nav
      aria-label="Main navigation"
      className={`${previewMode ? "sticky" : "fixed"} pure-phone-nav inset-x-0 bottom-0 z-40 mx-auto grid w-full max-w-md grid-cols-5 items-end border-t border-border bg-background/95 px-2 pt-2 backdrop-blur`}
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {TABS.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
        const scan = to === "/scan";
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            aria-label={scan ? "QR / Scan" : label}
            title={scan ? "QR / Scan" : label}
            className={`pure-phone-nav-link flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-center ${
              scan
                ? "-mt-5 text-primary-foreground"
                : active
                  ? "text-primary"
                  : "text-muted-foreground"
            }`}
          >
            <span className={scan ? "grid h-12 w-12 place-items-center rounded-full bg-primary shadow-card" : "grid h-6 w-8 place-items-center"}>
              <Icon className={scan ? "h-6 w-6" : "h-5 w-5"} aria-hidden="true" />
            </span>
            <span className="max-w-full text-[10px] font-medium leading-tight">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}