import { Landmark } from "lucide-react";
import type { Bank } from "@/lib/banks";
import { useBankRecord } from "@/hooks/use-bank-record";

type Size = "sm" | "md" | "lg";

const SIZES: Record<Size, { box: string; text: string; icon: string }> = {
  sm: { box: "h-8 w-8 rounded-lg", text: "text-[9px]", icon: "h-4 w-4" },
  md: { box: "h-10 w-10 rounded-xl", text: "text-[10px]", icon: "h-5 w-5" },
  lg: { box: "h-12 w-12 rounded-2xl", text: "text-[11px]", icon: "h-6 w-6" },
};

/**
 * Renders the bank's official logo when `logoUrl` is set, otherwise a
 * generic bank icon on the bank's brand color. Never falls back to random
 * imagery or AI placeholders.
 */
export function BankLogo({
  bank: suppliedBank,
  size = "md",
  className = "",
}: {
  bank?: (Pick<Bank, "name" | "short" | "color"> & { id?: string; logoUrl?: string | null }) | null;
  size?: Size;
  className?: string;
}) {
  const record = useBankRecord(suppliedBank?.id);
  const bank = record ?? suppliedBank;
  const s = SIZES[size];
  if (!bank) {
    return (
      <span
        className={`${s.box} grid place-items-center bg-muted text-muted-foreground ${className}`}
      >
        <Landmark className={s.icon} />
      </span>
    );
  }
  if (bank.logoUrl) {
    return (
      <span
        className={`${s.box} shrink-0 grid place-items-center overflow-hidden bg-card border border-border ${className}`}
      >
        <img
          src={bank.logoUrl}
          alt={`${bank.name} logo`}
          className="h-full w-full object-contain"
          loading="lazy"
        />
      </span>
    );
  }
  return (
    <span
      className={`${s.box} grid place-items-center text-white font-bold ${s.text} ${className}`}
      style={{ backgroundColor: bank.color }}
      aria-label={bank.name}
    >
      <Landmark className={s.icon} aria-hidden />
    </span>
  );
}
