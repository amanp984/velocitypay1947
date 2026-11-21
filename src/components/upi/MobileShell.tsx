import { type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, HelpCircle } from "lucide-react";
import { useAppSettings } from "@/lib/app-settings";
import { AppBrandingLockup } from "@/components/upi/AppBranding";

type Tone = "default" | "success" | "primary";

export function MobileShell({ children, tone = "default" }: { children: ReactNode; tone?: Tone }) {
  const bg =
    tone === "success"
      ? "bg-success-surface"
      : tone === "primary"
      ? "bg-primary"
      : "bg-background";
  return (
    <div className="app-screen min-h-[100dvh] w-full bg-muted/40 flex justify-center">
      <div className={`relative w-full max-w-md min-h-[100dvh] ${bg} shadow-card`}>{children}</div>
    </div>
  );
}

export function TopBar({
  title,
  tone = "default",
  rightSlot,
  showHelp,
}: {
  title?: string;
  tone?: Tone;
  rightSlot?: ReactNode;
  showHelp?: boolean;
}) {
  const router = useRouter();
  const settings = useAppSettings();
  const fg = tone === "primary" ? "text-primary-foreground" : "text-foreground";
  return (
    <>
      <div className={`header-gap flex items-center justify-between gap-2 px-5 pt-0 pb-2 ${fg}`}>
        <button
          onClick={() => router.history.back()}
          aria-label="Back"
          className="h-10 w-10 -ml-2 inline-flex items-center justify-center rounded-full hover:bg-foreground/5 active:bg-foreground/10"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          {title && <h2 className="truncate text-base font-semibold">{title}</h2>}
        </div>
        <div className="flex items-center gap-1">
          {rightSlot}
          {showHelp && (
            <Link
              to="/"
              aria-label="Help"
              className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-foreground/5"
            >
              <HelpCircle className="h-5 w-5" />
            </Link>
          )}
        </div>
      </div>
      <AppBrandingLockup settings={settings} background={false} foregroundColor={tone === "primary" ? "var(--primary-foreground)" : undefined} />
    </>
  );
}

export function BankBadge({ color, label }: { color: string; label: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white"
      style={{ backgroundColor: color }}
    >
      {label}
    </span>
  );
}
