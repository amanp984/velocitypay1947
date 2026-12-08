import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2, Pencil, Search, AtSign } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { deleteBeneficiary, useBeneficiaries } from "@/lib/upi-store";
import { getInitials } from "@/lib/initials";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBank } from "@/lib/banks";
import { toast } from "sonner";

export const Route = createFileRoute("/beneficiaries/")({
  head: () => ({ meta: [
    { title: "Manage Beneficiaries — FreedomPay" },
    { name: "description", content: "Search, review, edit and remove saved payees for simulated payments." },
    { property: "og:title", content: "Manage Beneficiaries — FreedomPay" },
    { property: "og:description", content: "Search, review, edit and remove saved payees for simulated payments." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: BenfList,
});

function BenfList() {
  const items = useBeneficiaries();
  const [q, setQ] = useState("");

  const filtered = items.filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q.toLowerCase()) ||
      b.accountNumber.toLowerCase().includes(q.toLowerCase()) ||
      b.nickname?.toLowerCase().includes(q.toLowerCase()),
  );

  const confirmDelete = async (id: string, name: string) => {
    if (!confirm(`Delete beneficiary "${name}"?`)) return;
    try {
      await deleteBeneficiary(id);
      toast.success("Beneficiary deleted");
    } catch {
      toast.error("Could not delete");
    }
  };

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
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, account or UPI ID"
            className="w-full rounded-2xl border border-border bg-card pl-9 pr-3 py-3 text-sm outline-none focus:border-bank"
          />
        </div>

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
        ) : filtered.length === 0 ? (
          <div className="mt-8 text-center text-sm text-muted-foreground">No matches.</div>
        ) : (
          <ul className="mt-4 rounded-2xl border border-border bg-card divide-y divide-border">
            {filtered.map((b) => {
              const isUpi = b.bankId === "upi";
              const bank = getBank(b.bankId);
              return (
                <li key={b.id} className="flex items-center gap-3 px-4 py-3">
                  {!isUpi && bank?.logoUrl ? (
                    <BankLogo bank={bank} size="md" />
                  ) : (
                    <span className="h-10 w-10 rounded-full bg-success/15 text-success grid place-items-center font-semibold text-sm">
                      {isUpi ? <AtSign className="h-5 w-5" /> : getInitials(b.name)}
                    </span>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {b.name}
                      {b.nickname && (
                        <span className="ml-2 text-xs text-muted-foreground">({b.nickname})</span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {isUpi ? b.accountNumber : `${b.bankName} • xx${b.accountNumber.slice(-4)}`}
                    </div>
                  </div>
                  <Link
                    to="/beneficiaries/add"
                    search={{ editId: b.id } as never}
                    aria-label="Edit"
                    className="h-9 w-9 grid place-items-center rounded-full hover:bg-muted"
                  >
                    <Pencil className="h-4 w-4 text-muted-foreground" />
                  </Link>
                  <button
                    onClick={() => confirmDelete(b.id, b.name)}
                    aria-label="Delete"
                    className="h-9 w-9 grid place-items-center rounded-full hover:bg-destructive/10 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}