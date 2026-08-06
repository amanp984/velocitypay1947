import { createFileRoute } from "@tanstack/react-router";
import { useAppSettings } from "@/lib/app-settings";
import { TrxnIntReceipt } from "@/components/upi/TrxnIntReceipt";
import type { Transaction } from "@/lib/upi-store";

const T: Transaction = {
  id: "sample",
  amount: 12499,
  type: "sent",
  status: "success",
  beneficiaryName: "Anjali Sarees",
  accountNumber: "912010056781051",
  upiId: "anjali.sarees@upi",
  bankId: "hdfc-bank",
  bankName: "HDFC Bank",
  utr: "420505363234",
  txnId: "FP93776885777D435",
  note: "Saree purchase",
  fromBankId: "state-bank-of-india",
  fromBankName: "State Bank of India",
  fromAccountMasked: "XXXX7494",
  createdAt: 1770000000000,
};

export const Route = createFileRoute("/dev-trxn-preview")({
  component: () => {
    const s = useAppSettings();
    const k = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("p") : null;
    return <TrxnIntReceipt txn={T} settings={s} presetKey={k ?? undefined} />;
  },
});
