import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankPicker } from "@/components/upi/BankPicker";
import { PrimaryAccountBar } from "@/components/upi/PrimaryAccountBar";

export const Route = createFileRoute("/to-bank/")({
  head: () => ({ meta: [
    { title: "Choose Bank Payment — FreedomPay" },
    { name: "description", content: "Choose a recipient bank or a linked account for a simulated transfer." },
    { property: "og:title", content: "Choose Bank Payment — FreedomPay" },
    { property: "og:description", content: "Choose a recipient bank or a linked account for a simulated transfer." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ToBank,
});

function ToBank() {
  const nav = useNavigate();

  return (
    <MobileShell>
      <TopBar title="To Bank & Self A/c" />
      <div className="px-5 pb-10">
        <PrimaryAccountBar label="Sending from" />

        <h3 className="mt-5 mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Beneficiary Bank
        </h3>

        <BankPicker
          label="Select Bank"
          placeholder="Tap to select beneficiary bank"
          onChange={(bankId) => nav({ to: "/to-bank/$bankId", params: { bankId } })}
        />

        <p className="mt-3 text-xs text-muted-foreground px-1">
          Search and select the bank where the recipient holds their account. You will enter the account number on the next step.
        </p>
      </div>
    </MobileShell>
  );
}