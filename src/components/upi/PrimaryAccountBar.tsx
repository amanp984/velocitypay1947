import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { maskAccount, usePrimaryAccount } from "@/lib/upi-store";

export function PrimaryAccountBar({ label = "Pay from" }: { label?: string }) {
  const p = usePrimaryAccount();
  const bank = useBankRecord(p.bankId);
  return (
    <Link
      to="/manage-accounts"
      className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3 active:scale-[0.99]"
    >
      <BankLogo bank={bank} size="sm" />
      <span className="flex-1 min-w-0">
        <span className="block text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
          {label}
        </span>
        <span className="block text-sm font-semibold truncate">
          {bank?.name ?? "Bank"} • {maskAccount(p.accountNumber)}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );
}
