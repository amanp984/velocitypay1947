import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, AtSign, Plus, Pencil, Trash2, Users, CheckCircle2 } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import {
  buildDraftFrom,
  deleteBeneficiary,
  findBeneficiaryByUpi,
  formatINR,
  setDraft,
  useBeneficiaries,
  useTransactions,
} from "@/lib/upi-store";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBank } from "@/lib/banks";
import { getInitials } from "@/lib/initials";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { PhonePeSendMoneyScreen } from "@/components/upi/PhonePeTransferScreens";
import { toast } from "sonner";


export const Route = createFileRoute("/pay-anyone")({
  validateSearch: (search: Record<string, unknown>) => search["from"] === "to-bank" ? { from: "to-bank" as const } : {},
  head: () => ({ meta: [
    { title: "Pay Anyone — FreedomPay" },
    { name: "description", content: "Choose a saved recipient or enter a UPI ID to prepare a simulated payment." },
    { property: "og:title", content: "Pay Anyone — FreedomPay" },
    { property: "og:description", content: "Choose a saved recipient or enter a UPI ID to prepare a simulated payment." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PayAnyone,
});

function PayAnyone() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const { from } = Route.useSearch();
  const [upi, setUpi] = useState("");
  const beneficiaries = useBeneficiaries();
  const transactions = useTransactions();
  const [q, setQ] = useState("");

  const filtered = beneficiaries.filter(
    (b) =>
      !q ||
      b.name.toLowerCase().includes(q.toLowerCase()) ||
      b.accountNumber.includes(q) ||
      b.nickname?.toLowerCase().includes(q.toLowerCase()),
  );

  // Live-lookup saved UPI beneficiary as the user types.
  const matchedUpi = useMemo(() => {
    const v = upi.trim();
    if (!v.includes("@")) return undefined;
    return findBeneficiaryByUpi(v);
    // beneficiaries dependency ensures re-check when store updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [upi, beneficiaries]);

  const goWithUpi = () => {
    const v = upi.trim();
    if (!v) return;
    if (/^\+?\d{8,15}$/.test(v)) {
      toast.error("Mobile-number lookup is not connected. Use a saved recipient or enter their UPI ID.");
      return;
    }
    if (!/^[\w.-]{2,}@[\w.-]{2,}$/.test(v)) {
      toast.error("Enter a valid UPI ID or choose a saved bank recipient.");
      return;
    }
    const saved = findBeneficiaryByUpi(v);
    setDraft(
      buildDraftFrom({
        recipientName: saved?.name ?? v.split("@")[0],
        upiId: v,
        bankId: "upi",
        bankName: "UPI",
        isSavedBeneficiary: !!saved,
        beneficiaryId: saved?.id,
      }),
    );
    nav({ to: "/pay/amount" });
  };

  if (isPhonePeGloballyActive(settings)) return <PhonePeSendMoneyScreen backFromToBank={from === "to-bank"} />;

  const recentRecipients = transactions.filter((txn) => txn.type === "sent" && txn.beneficiaryName.trim()).filter((txn, index, list) => list.findIndex((candidate) => candidate.beneficiaryName.toLowerCase() === txn.beneficiaryName.toLowerCase()) === index).slice(0, 6);
  const payRecent = (txn: (typeof recentRecipients)[number]) => {
    const upiId = txn.upiId || (txn.bankId === "upi" ? txn.accountNumber : undefined);
    const accountNumber = txn.bankId === "upi" ? undefined : txn.accountNumber;
    setDraft(buildDraftFrom({
      recipientName: txn.beneficiaryName,
      bankId: txn.bankId,
      bankName: txn.bankName,
      ...(upiId ? { upiId } : {}),
      ...(accountNumber ? { accountNumber } : {}),
    }));
    nav({ to: "/pay/amount" });
  };


  return (
    <MobileShell>
      <TopBar title="Pay Anyone" />
      <div className="px-5 pb-10">
        <PrimaryAccountBar />

        <div className="relative mt-4">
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
        {matchedUpi && (
          <div className="mt-2 flex items-center gap-1.5 px-1 text-xs text-success">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="font-medium">{matchedUpi.name}</span>
            <span className="text-muted-foreground">· saved beneficiary</span>
          </div>
        )}


        <div className="mt-5 grid grid-cols-2 gap-3">
          <Link
            to="/beneficiaries/add"
            className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3 active:scale-[0.99]"
          >
            <Plus className="h-5 w-5 text-bank" />
            <span className="text-sm font-semibold">Add Beneficiary</span>
          </Link>
          <Link
            to="/beneficiaries"
            className="rounded-2xl border border-border bg-card p-4 flex items-center gap-3 active:scale-[0.99]"
          >
            <Users className="h-5 w-5 text-bank" />
            <span className="text-sm font-semibold">Manage</span>
          </Link>
        </div>

        <div className="mt-5 relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search beneficiary"
            className="w-full rounded-2xl border border-border bg-card pl-9 pr-3 py-3 text-sm outline-none focus:border-bank"
          />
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
              <li key={b.id} className="flex items-center gap-3 px-3 py-3">
                <button
                  onClick={() => {
                    const isUpi = b.bankId === "upi";
                    setDraft(
                      buildDraftFrom({
                        recipientName: b.name,
                        accountNumber: isUpi ? undefined : b.accountNumber,
                        upiId: isUpi ? b.accountNumber : undefined,
                        ifsc: b.ifsc,
                        bankId: b.bankId,
                        bankName: b.bankName,
                        isSavedBeneficiary: true,
                        beneficiaryId: b.id,
                      }),
                    );
                    nav({ to: "/pay/amount" });
                  }}
                  className="flex-1 flex items-center gap-3 min-w-0 text-left"
                >
                  {(() => {
                    const isUpi = b.bankId === "upi";
                    const bank = getBank(b.bankId);
                    if (!isUpi && bank?.logoUrl) return <BankLogo bank={bank} size="md" />;
                    return (
                      <span className="h-10 w-10 rounded-full bg-success/15 text-success grid place-items-center font-semibold text-sm">
                        {isUpi ? <AtSign className="h-5 w-5" /> : getInitials(b.name)}
                      </span>
                    );
                  })()}
                  <span className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {b.name}
                      {b.nickname && <span className="ml-2 text-xs text-muted-foreground">({b.nickname})</span>}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {b.bankId === "upi" ? b.accountNumber : `${b.bankName} • xx${b.accountNumber.slice(-4)}`}
                    </div>
                  </span>
                </button>
                <Link
                  to="/beneficiaries/add"
                  search={{ editId: b.id } as never}
                  aria-label="Edit"
                  className="h-9 w-9 grid place-items-center rounded-full hover:bg-muted"
                >
                  <Pencil className="h-4 w-4 text-muted-foreground" />
                </Link>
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

        {isPaytmGloballyActive(settings) && <section className="mt-6">
          <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent recipients</h3><span className="text-[10px] text-muted-foreground">From saved transactions</span></div>
          {recentRecipients.length ? <ul className="divide-y divide-border rounded-2xl border border-border bg-card">{recentRecipients.map((txn) => <li key={txn.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{txn.beneficiaryName}</p><p className="mt-1 truncate text-xs text-muted-foreground">{txn.bankName} · {formatINR(txn.amount)} previously</p></div><button type="button" onClick={() => payRecent(txn)} className="rounded-full border px-3 py-2 text-xs font-semibold">Pay again</button></li>)}</ul> : <p className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">No saved payment recipients yet.</p>}
        </section>}
      </div>
      <Link
        to="/admin/dashboard"
        aria-label="Admin panel"
        className="absolute bottom-1 right-2 z-10 text-[10px] text-muted-foreground/30 hover:text-muted-foreground"
      >
        Admin
      </Link>
    </MobileShell>
  );
}
