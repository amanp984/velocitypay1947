import { type ReactNode } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, HelpCircle } from "lucide-react";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { PaytmBrand } from "@/components/upi/PaytmInterface";

type Tone = "default" | "success" | "primary";

export function MobileShell({ children, tone = "default" }: { children: ReactNode; tone?: Tone }) {
  const settings = useAppSettings();
  const phonePe = isPhonePeGloballyActive(settings);
  const paytm = isPaytmGloballyActive(settings);
  const bg =
    tone === "success"
      ? "bg-success-surface"
      : tone === "primary"
      ? "bg-primary"
      : "bg-background";
  return (
    <div className={`app-screen min-h-[100dvh] w-full flex justify-center ${phonePe ? "phone-pe-route-screen" : paytm ? "paytm-route-screen" : "bg-muted/40"}`}>
      <div
        className={`relative w-full max-w-md min-h-[100dvh] shadow-card ${phonePe ? "phone-pe-route-content pb-24" : paytm ? "paytm-route-content pb-24" : bg}`}
        style={phonePe ? {
          backgroundColor: tone === "primary" ? settings.phonePeConfig.colors.primary : settings.phonePeConfig.colors.background,
          color: tone === "primary" ? "var(--primary-foreground)" : settings.phonePeConfig.colors.text,
        } : paytm ? {
          backgroundColor: tone === "primary" ? settings.paytmConfig.colors.accent : settings.paytmConfig.colors.background,
          color: tone === "primary" ? "#ffffff" : settings.paytmConfig.colors.text,
        } : undefined}
      >{children}</div>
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
  const phonePe = isPhonePeGloballyActive(settings);
  const paytm = isPaytmGloballyActive(settings);
  const fg = tone === "primary" || phonePe ? "text-primary-foreground" : "text-foreground";
  const headerStyle = phonePe
    ? { backgroundColor: settings.branding.headerBackground || settings.phonePeConfig.colors.primary }
    : paytm
      ? { backgroundColor: tone === "primary" ? settings.paytmConfig.colors.accent : settings.paytmConfig.branding.headerBackground, color: tone === "primary" ? "#ffffff" : settings.paytmConfig.colors.text }
      : undefined;
  return (
    <div className={phonePe ? "phone-pe-route-header" : paytm ? "paytm-route-header" : undefined} style={headerStyle}>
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
      {paytm ? <><div className="px-5 pb-2"><PaytmBrand settings={settings} compact /></div><p className="px-5 pb-2 text-center text-[9px] font-bold uppercase tracking-wide text-current opacity-75">Test mode · No bank or UPI transfer</p></> : <AppBrandingLockup
        settings={settings}
        background={false}
        foregroundColor={tone === "primary" || phonePe ? "var(--primary-foreground)" : undefined}
        className={phonePe ? "px-5 pb-3" : ""}
      />}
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
