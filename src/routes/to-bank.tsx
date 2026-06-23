import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Users, Plus, ArrowLeftRight } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BANKS } from "@/lib/banks";

export const Route = createFileRoute("/to-bank")({
  head: () => ({ meta: [{ title: "To Bank & Self A/c — PayFlow" }] }),
  component: ToBank,
});

function ToBank() {
  return (
    <MobileShell>
      <TopBar title="To Bank & Self A/c" />
      <div className="px-5 pb-10">
        <h3 className="text-[22px] font-bold tracking-tight">Transfer to</h3>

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
        <ul className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
          {BANKS.map((b) => (
            <li key={b.id}>
              <Link
                to="/to-bank/$bankId"
                params={{ bankId: b.id }}
                className="flex items-center gap-3 px-4 py-3.5 hover:bg-muted/60"
              >
                <span
                  className="h-10 w-10 rounded-xl grid place-items-center text-white font-bold text-[11px]"
                  style={{ backgroundColor: b.color }}
                >
                  {b.short.slice(0, 4)}
                </span>
                <span className="flex-1 font-medium">{b.name}</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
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
