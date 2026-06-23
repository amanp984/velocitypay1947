import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search, User, AtSign } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { setDraft, useBeneficiaries, SELF_ACCOUNT } from "@/lib/upi-store";

export const Route = createFileRoute("/pay-anyone")({
  head: () => ({ meta: [{ title: "Pay Anyone — PayFlow" }] }),
  component: PayAnyone,
});

function PayAnyone() {
  const nav = useNavigate();
  const [upi, setUpi] = useState("");
  const beneficiaries = useBeneficiaries();
  const [q, setQ] = useState("");

  const filtered = beneficiaries.filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q.toLowerCase()) ||
      b.accountNumber.includes(q) ||
      b.nickname?.toLowerCase().includes(q.toLowerCase()),
  );

  const goWithUpi = () => {
    if (!upi.trim()) return;
    setDraft({
      recipientName: upi.split("@")[0],
      upiId: upi.trim(),
      bankId: "upi",
      bankName: "UPI",
      fromBankId: SELF_ACCOUNT.bankId,
      fromAccountMasked: SELF_ACCOUNT.masked,
    });
    nav({ to: "/pay/amount" });
  };

  return (
    <MobileShell>
      <TopBar title="Pay Anyone" />
      <div className="px-5 pb-10">
        <div className="relative">
          <AtSign className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={upi}
            onChange={(e) => setUpi(e.target.value)}
            placeholder="Enter UPI ID or mobile number"
            className="w-full rounded-2xl border border-border bg-card pl-9 pr-24 py-3.5 text-sm outline-none focus:border-bank"
          />
          <button
            onClick={goWithUpi}
            className="absolute right-1.5 top-1.5 bottom-1.5 px-4 rounded-xl bg-bank text-bank-foreground text-sm font-semibold"
          >
            Pay
          </button>
        </div>

        <div className="mt-6">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search beneficiary"
              className="w-full rounded-2xl border border-border bg-card pl-9 pr-3 py-3 text-sm outline-none focus:border-bank"
            />
          </div>
        </div>

        <h3 className="mt-6 mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Saved Beneficiaries
        </h3>
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No saved beneficiaries yet.
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {filtered.map((b) => (
              <li key={b.id}>
                <button
                  onClick={() => {
                    setDraft({
                      recipientName: b.name,
                      accountNumber: b.accountNumber,
                      bankId: b.bankId,
                      bankName: b.bankName,
                      fromBankId: SELF_ACCOUNT.bankId,
                      fromAccountMasked: SELF_ACCOUNT.masked,
                    });
                    nav({ to: "/pay/amount" });
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/60"
                >
                  <span className="h-10 w-10 rounded-full bg-success/15 text-success grid place-items-center font-semibold">
                    {b.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="flex-1 min-w-0">
                    <div className="font-medium truncate">{b.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {b.bankName} • xx{b.accountNumber.slice(-4)}
                    </div>
                  </span>
                  <User className="h-4 w-4 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
