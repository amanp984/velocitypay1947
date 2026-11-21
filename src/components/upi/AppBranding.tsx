import type { CSSProperties } from "react";
import { FONTS, normalizeBrandingConfig, type AppSettings } from "@/lib/app-settings";

export function AppBrandingLockup({
  settings,
  logoUrl,
  background = true,
  foregroundColor,
  className = "",
}: {
  settings: AppSettings;
  logoUrl?: string;
  background?: boolean;
  foregroundColor?: string;
  className?: string;
}) {
  const branding = normalizeBrandingConfig(settings.branding);
  const shownLogo = logoUrl ?? settings.appLogoUrl;
  const height = Math.max(52, branding.logoSize + branding.headerSpacing * 2);
  const style: CSSProperties = {
    height: `${height}px`,
    backgroundColor: background ? branding.headerBackground || undefined : undefined,
    color: branding.brandColor || foregroundColor || "var(--primary)",
    fontFamily: FONTS[branding.fontKey]?.family ?? FONTS.system.family,
  };

  return (
    <div className={`app-branding-lockup relative w-full overflow-hidden ${className}`} style={style}>
      {branding.logoVisible && shownLogo && (
        <img
          src={shownLogo}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 object-contain"
          style={{
            left: `${branding.logoX}%`,
            top: `${branding.logoY}%`,
            width: `${branding.logoSize}px`,
            height: `${branding.logoSize}px`,
          }}
        />
      )}
      <div
        className="absolute max-w-[42%] -translate-x-1/2 -translate-y-1/2 leading-tight"
        style={{
          left: `${branding.nameX}%`,
          top: `${branding.nameY}%`,
          textAlign: branding.textAlignment,
          fontSize: `${branding.fontSize}px`,
          fontWeight: branding.fontWeight,
        }}
      >
        <p className="truncate">{settings.appName || "Application"}</p>
        {branding.tagline && <p className="mt-0.5 truncate text-[0.72em] font-normal opacity-75">{branding.tagline}</p>}
      </div>
    </div>
  );
}