import { useMemo, useState } from "react";
import { Search, ChevronDown, X } from "lucide-react";
import { BANKS, searchBanks, type Bank } from "@/lib/banks";
import { BankLogo } from "./BankLogo";

/**
 * Searchable bank selector used in: Add Account, Change Primary Account,
 * Pay Anyone, To Bank & Self A/c, Manage Accounts, Add Beneficiary.
 * Renders [BankLogo] + Bank Name. Search is instant and mobile-friendly.
 */
export function BankPicker({
  value,
  onChange,
  label = "Bank",
  placeholder = "Select bank",
}: {
  value?: string;
  onChange: (bankId: string) => void;
  label?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = BANKS.find((b) => b.id === value);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full text-left rounded-2xl border border-border bg-card px-4 py-3 focus:border-bank"
      >
        <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
          {label}
        </div>
        <div className="mt-1.5 flex items-center gap-3">
          <BankLogo bank={selected} size="sm" />
          <span className={`flex-1 min-w-0 truncate text-base font-medium ${selected ? "" : "text-muted-foreground"}`}>
            {selected?.name ?? placeholder}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        </div>
      </button>

      {open && <BankPickerSheet onPick={(b) => { onChange(b.id); setOpen(false); }} onClose={() => setOpen(false)} />}
    </>
  );
}

function BankPickerSheet({ onPick, onClose }: { onPick: (b: Bank) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => searchBanks(q), [q]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-foreground/40" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-background rounded-t-3xl sm:rounded-3xl shadow-card max-h-[85vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h3 className="text-lg font-bold">Select bank</h3>
          <button onClick={onClose} aria-label="Close" className="h-9 w-9 grid place-items-center rounded-full hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 pb-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search bank by name"
              className="w-full rounded-2xl border border-border bg-card pl-9 pr-3 py-3 text-sm outline-none focus:border-bank"
            />
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto pb-4">
          {results.length === 0 ? (
            <li className="px-5 py-10 text-center text-sm text-muted-foreground">No banks found</li>
          ) : (
            results.map((b) => (
              <li key={b.id}>
                <button
                  onClick={() => onPick(b)}
                  className="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-muted/60 active:bg-muted"
                >
                  <BankLogo bank={b} size="sm" />
                  <span className="flex-1 min-w-0">
                    <div className="font-medium truncate">{b.name}</div>
                    <div className="text-[11px] text-muted-foreground">{b.category}</div>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
