import { useEffect, useState } from "react";
import type { BannerConfig } from "@/lib/screen-config";

/**
 * Auto-rotating promotional banner. Slides advance on the admin-configured
 * interval and can be swiped through with the dots.
 */
export function PromoBanner({ config, className = "" }: { config: BannerConfig; className?: string }) {
  const slides = config.slides ?? [];
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!config.enabled || slides.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), config.intervalMs);
    return () => clearInterval(t);
  }, [config.enabled, config.intervalMs, slides.length]);

  if (!config.enabled || slides.length === 0) return null;
  const active = slides[i % slides.length];

  return (
    <div className={className}>
      <div
        className="relative overflow-hidden rounded-3xl shadow-card"
        style={{ height: config.height, backgroundColor: active.bg || "var(--primary)" }}
      >
        {slides.map((s, idx) => (
          <div
            key={s.id}
            className="absolute inset-0 transition-opacity duration-500"
            style={{ opacity: idx === i % slides.length ? 1 : 0, backgroundColor: s.bg || "var(--primary)" }}
            aria-hidden={idx !== i % slides.length}
          >
            {s.imageUrl ? (
              <img src={s.imageUrl} alt={s.title || "Promotional banner"} className="h-full w-full object-cover" />
            ) : null}
            {(s.title || s.subtitle) && (
              <div className="absolute inset-0 flex flex-col justify-center gap-1 px-5"
                style={{ background: s.imageUrl ? "linear-gradient(90deg, rgba(0,0,0,.55), rgba(0,0,0,.05))" : "none" }}>
                {s.title && <p className="text-base font-bold text-white drop-shadow">{s.title}</p>}
                {s.subtitle && <p className="text-xs text-white/85 drop-shadow">{s.subtitle}</p>}
              </div>
            )}
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setI(idx)}
              aria-label={`Show banner ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${idx === i % slides.length ? "w-5 bg-primary" : "w-1.5 bg-border"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
