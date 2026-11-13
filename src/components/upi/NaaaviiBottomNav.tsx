import { Compass, House, Landmark, ReceiptText, ShieldCheck } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useAppSettings } from "@/lib/app-settings";

const TABS = [
  { to: "/", label: "Home", icon: House },
  { to: "/recharge", label: "Recharge & Bills", icon: Landmark },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/insurance", label: "Insurance", icon: ShieldCheck },
  { to: "/history", label: "History", icon: ReceiptText },
] as const;

export function NaaaviiBottomNav() {
  const settings = useAppSettings();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  if (settings.uiPreset !== "naaavii" || pathname.startsWith("/admin") || pathname.startsWith("/pay/") || pathname.startsWith("/scan")) return null;

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto grid w-full max-w-md grid-cols-5 border-t border-border bg-background/95 px-1 pt-2 backdrop-blur naaavii-nav"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      {TABS.map(({ to, label, icon: Icon }) => {
        const active = to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            aria-label={label}
            title={label}
            className={`naaavii-transition flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-center ${active ? "text-primary" : "text-muted-foreground"}`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {settings.naaaviiConfig.bottomNavStyle === "labels" && (
              <span className="max-w-full text-[9px] font-medium leading-tight">{label}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}