import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus, Trash2 } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { deleteBeneficiary, useBeneficiaries } from "@/lib/upi-store";

export const Route = createFileRoute("/beneficiaries")({
  head: () => ({ meta: [{ title: "Manage Beneficiaries — PayFlow" }] }),
  component: BenfList,
});

function BenfList() {
  const items = useBeneficiaries();
  return (
    <MobileShell>
      <TopBar
        title="Manage Beneficiary"
        rightSlot={
          <Link to="/beneficiaries/add" aria-label="Add" className="h-10 w-10 grid place-items-center rounded-full hover:bg-muted">
            <Plus className="h-5 w-5" />
          </Link>
        }
      />
      <div className="px-5 pb-10">
        {items.length === 0 ? (
          <div className="mt-12 text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-bank-surface grid place-items-center text-bank text-2xl">
              👥
            </div>
            <h3 className="mt-4 font-semibold">No saved beneficiaries</h3>
            <p className="mt-1 text-sm text-muted-foreground">Add a payee to make transfers faster.</p>
            <Link
              to="/beneficiaries/add"
              className="mt-5 inline-flex rounded-2xl bg-success text-success-foreground font-semibold px-5 py-3"
            >
              Add Beneficiary
            </Link>
          </div>
        ) : (
          <ul className="rounded-2xl border border-border bg-card divide-y divide-border">
            {items.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-4 py-3">
                <span className="h-10 w-10 rounded-full bg-success/15 text-success grid place-items-center font-semibold">
                  {b.name.charAt(0).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">
                    {b.name}
                    {b.nickname && (
                      <span className="ml-2 text-xs text-muted-foreground">({b.nickname})</span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {b.bankName} • xx{b.accountNumber.slice(-4)}
                  </div>
                </div>
                <button
                  onClick={() => deleteBeneficiary(b.id)}
                  aria-label="Delete"
                  className="h-9 w-9 grid place-items-center rounded-full hover:bg-destructive/10 text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
