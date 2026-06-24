import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronRight, Users, Plus, ArrowLeftRight, Search } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { searchBanks } from "@/lib/banks";

export const Route = createFileRoute("/to-bank")({
  head: () => ({ meta: [{ title: "To Bank & Self A/c — FreedomPay" }] }),
  component: ToBank,
});

function ToBank() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const banks = useMemo(() => searchBanks(q), [q]);

  return (
    <MobileShell>
      <TopBar title="To Bank & Self A/c" />
      <div className="px-5 pb-10">
        <h3 className="text-[20px] font-bold tracking-tight">Transfer to</h3>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link
            to="/self-transfer"
            className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col gap-2 active:scale-[0.99]"
          >
            <ArrowLeftRight className="h-5 w-5 text-bank" />
            <div className="font-semibold">Self Transfer</div>
            <div className="text-xs text-muted-foreground">Between your accounts</div>
          </Link>
          <Link
            to="/beneficiaries"
            className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col gap-2 active:scale-[0.99]"
          >
            <Users className="h-5 w-5 text-bank" />
            <div className="font-semibold">Manage Beneficiary</div>
            <div className="text-xs text-muted-foreground">Saved payees</div>
          </Link>
        </div>

        <h3 className="mt-7 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Select Bank
        </h3>

        <div className="relative mb-3">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search bank"
            className="w-full rounded-2xl border border-border bg-card pl-9 pr-3 py-3 text-sm outline-none focus:border-bank"
          />
        </div>

        <ul className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
          {banks.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-muted-foreground">No banks found</li>
          ) : (
            banks.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => nav({ to: "/to-bank/$bankId", params: { bankId: b.id } })}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/60"
                >
                  <BankLogo bank={b} size="sm" />
                  <span className="flex-1 min-w-0">
                    <div className="font-medium truncate text-sm">{b.name}</div>
                    <div className="text-[11px] text-muted-foreground">{b.category}</div>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </button>
              </li>
            ))
          )}
        </ul>

        <Link
          to="/beneficiaries/add"
          className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-bank"
        >
          <Plus className="h-4 w-4" /> Add new beneficiary
        </Link>
      </div>
    </MobileShell>
  );
}
