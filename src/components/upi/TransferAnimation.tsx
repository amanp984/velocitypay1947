import { Check } from "lucide-react";
import { getInitials } from "@/lib/initials";
import type { PopupTemplate, ScreensConfig } from "@/lib/screen-config";

type Phase = "transfer" | "success";

const GREEN = "#0a8f4f";
const ORANGE = "#f15a22";

/** Vertical "data packet" lines that flow from sender to receiver. */
const BARS = [
  { x: -22, h: 26, color: GREEN, dur: 1.4, delay: 0 },
  { x: -11, h: 16, color: ORANGE, dur: 1.6, delay: 0.5 },
  { x: 0, h: 34, color: GREEN, dur: 1.3, delay: 0.2 },
  { x: 0, h: 18, color: ORANGE, dur: 1.5, delay: 0.9 },
  { x: 11, h: 24, color: ORANGE, dur: 1.45, delay: 0.35 },
  { x: 22, h: 30, color: GREEN, dur: 1.55, delay: 0.7 },
  { x: -16, h: 14, color: GREEN, dur: 1.7, delay: 1.1 },
];

function Circle({ initials }: { initials: string }) {
  return (
    <div className="relative grid place-items-center">
      <span
        className="absolute h-14 w-14 rounded-full"
        style={{ background: "#cdddff", animation: "upi-pulse 1.8s ease-out infinite" }}
      />
      <span
        className="absolute h-14 w-14 rounded-full"
        style={{ background: "#cdddff", animation: "upi-pulse 1.8s ease-out 0.9s infinite" }}
      />
      <div
        className="relative h-14 w-14 rounded-full grid place-items-center text-sm font-bold tracking-wide"
        style={{ background: "#d6e3ff", color: "#3a5bd9" }}
      >
        {initials}
      </div>
    </div>
  );
}

function Loader({ template, accent }: { template: PopupTemplate; accent: string }) {
  if (template === "p2") {
    return (
      <span
        className="h-16 w-16 rounded-full border-4 border-muted"
        style={{ borderTopColor: accent, animation: "spin 0.9s linear infinite" }}
      />
    );
  }
  if (template === "p5") {
    return (
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-3 w-3 rounded-full"
            style={{ background: accent, animation: `upi-pulse 1.2s ease-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>
    );
  }
  return null;
}

export function TransferAnimation({
  senderName,
  receiverName,
  phase,
  screens,
}: {
  senderName?: string | null;
  receiverName?: string | null;
  phase: Phase;
  screens?: ScreensConfig;
}) {
  const senderInitials = getInitials(senderName);
  const receiverInitials = getInitials(receiverName);
  const template = (screens?.popupTemplate ?? "p1") as PopupTemplate;
  const accent = screens?.colors.popupAccent || "#1f6e57";
  const bg = screens?.colors.popupBg || "";
  const L = screens?.labels;

  const sheet = template === "p3";
  const blurred = template === "p4";

  const inner = (
    <>
      <div className="grid place-items-center" style={{ minHeight: sheet ? 180 : 260 }}>
        {phase === "transfer" ? (
          template === "p1" || template === "p3" || template === "p4" ? (
            <div className="flex flex-col items-center">
              <Circle initials={senderInitials} />
              <div
                className="relative my-2 h-[120px] w-20 overflow-hidden"
                style={{
                  WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)",
                  maskImage: "linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)",
                }}
              >
                {BARS.map((b, i) => (
                  <span
                    key={i}
                    className="absolute top-0 rounded-full"
                    style={{
                      left: "50%",
                      marginLeft: b.x - 1.5,
                      width: 3,
                      height: b.h,
                      background: b.color,
                      animation: `upi-flow ${b.dur}s linear ${b.delay}s infinite`,
                    }}
                  />
                ))}
              </div>
              <Circle initials={receiverInitials} />
            </div>
          ) : (
            <Loader template={template} accent={accent} />
          )
        ) : (
          <div
            className="grid h-20 w-20 place-items-center rounded-full"
            style={{ background: accent, animation: "upi-pop 0.5s ease-out both" }}
          >
            <Check className="h-10 w-10 text-white" strokeWidth={3} />
          </div>
        )}
      </div>

      <div className={sheet ? "mt-2 text-center" : "absolute inset-x-0 bottom-24 text-center"}
        style={{ animation: "upi-fade-up 0.4s ease-out both" }}>
        <div className="text-base font-semibold text-foreground">
          {phase === "success" ? `Test · ${L?.popupSuccessTitle ?? "Payment Successful"}` : (L?.popupWaitTitle ?? "Please wait...")}
        </div>
        <div className="mt-1 text-sm text-muted-foreground">{L?.popupWaitSubtitle ?? "Do not close the app"}</div>
        <div className="mt-1 text-[10px] font-semibold text-muted-foreground">SIMULATED TRANSACTION · NO REAL BANK OR UPI TRANSFER</div>
      </div>
    </>
  );

  if (sheet) {
    return (
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/40">
        <div className="w-full max-w-md rounded-t-3xl bg-background px-5 pb-10 pt-6" style={{ backgroundColor: bg || undefined }}>
          {inner}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center ${blurred ? "backdrop-blur-md bg-background/80" : "bg-background"}`}
      style={{ backgroundColor: blurred ? undefined : bg || undefined }}
    >
      {inner}
    </div>
  );
}
