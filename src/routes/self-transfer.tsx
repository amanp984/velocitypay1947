import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeftRight } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import {
  buildDraftFrom,
  formatINR,
  getPrimaryAccount,
  maskAccount,
  setDraft,
  useAccounts,
} from "@/lib/upi-store";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";
import { useAppSettings } from "@/lib/app-settings";
import { isPhonePeGloballyActive } from "@/lib/active-interface";
import { PhonePeSelfTransferScreen } from "@/components/upi/PhonePeTransferScreens";

export const Route = createFileRoute("/self-transfer")({
  head: () => ({ meta: [
    { title: "Self Transfer — FreedomPay" },
    { name: "description", content: "Prepare a simulated transfer between your linked bank accounts." },
    { property: "og:title", content: "Self Transfer — FreedomPay" },
    { property: "og:description", content: "Prepare a simulated transfer between your linked bank accounts." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: SelfTransfer,
});

function SelfTransfer() {
  const settings = useAppSettings();
  const nav = useNavigate();
  const accounts = useAccounts();
  const primary = getPrimaryAccount();
  const others = accounts.filter((a) => a.id !== primary.id);

  if (isPhonePeGloballyActive(settings)) return <PhonePeSelfTransferScreen />;

  return (
    <MobileShell>
      <TopBar title="Self Transfer" />
      <div className="px-5 pb-10">
        <PrimaryAccountBar label="From" />

        <h3 className="mt-5 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          To your account
        </h3>
        {others.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Add another bank account in Manage Accounts to transfer to yourself.
          </div>
        ) : (
          <ul className="space-y-3">
            {others.map((a) => (
              <li key={a.id}>
                <button
                  onClick={() => {
                    setDraft(
                      buildDraftFrom({
                        recipientName: a.holderName + " — " + a.bankName,
                        accountNumber: a.accountNumber,
                        ifsc: a.ifsc,
                        bankId: a.bankId,
                        bankName: a.bankName,
                        isSavedBeneficiary: true,
                      }),
                    );
                    nav({ to: "/pay/amount" });
                  }}
                  className="w-full text-left rounded-2xl border border-border bg-card p-4 flex items-center gap-3 active:scale-[0.99]"
                >
                  <span className="h-11 w-11 rounded-xl bg-bank-surface text-bank grid place-items-center">
                    <ArrowLeftRight className="h-5 w-5" />
                  </span>
                  <span className="flex-1">
                    <div className="font-semibold">{a.bankName}</div>
                    <div className="text-xs text-muted-foreground">{maskAccount(a.accountNumber)}</div>
                  </span>
                  <span className="text-sm font-semibold">{formatINR(a.balance)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
