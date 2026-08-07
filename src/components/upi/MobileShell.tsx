import { type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, HelpCircle } from "lucide-react";

type Tone = "default" | "success" | "primary";

export function MobileShell({ children, tone = "default" }: { children: ReactNode; tone?: Tone }) {
  const bg =
    tone === "success"
      ? "bg-success-surface"
      : tone === "primary"
      ? "bg-primary"
      : "bg-background";
  return (
    <div className="min-h-screen w-full bg-muted/40 flex justify-center">
      <div className={`relative w-full max-w-md min-h-screen ${bg} shadow-card`}>{children}</div>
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
  const fg = tone === "primary" ? "text-primary-foreground" : "text-foreground";
  return (
    <div className={`header-gap flex items-center justify-between px-5 pt-5 pb-3 ${fg}`}>
      <button
        onClick={() => router.history.back()}
        aria-label="Back"
        className="h-10 w-10 -ml-2 inline-flex items-center justify-center rounded-full hover:bg-foreground/5 active:bg-foreground/10"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      {title ? <h2 className="text-base font-semibold">{title}</h2> : <span />}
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
