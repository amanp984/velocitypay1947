import { statusMeta } from "./screen-config";
import type { Transaction } from "./upi-store";

export type PhonePeHistoryPresentation = {
  amountTone: "text-destructive" | "text-warning" | "text-success" | "text-foreground";
  statusLabel: string | null;
};

export function getPhonePeHistoryPresentation(
  status: Transaction["status"],
  type: Transaction["type"],
): PhonePeHistoryPresentation {
  const amountTone = status === "failed"
    ? "text-destructive"
    : status === "pending" || status === "processing" || status === "incomplete"
      ? "text-warning"
      : type === "received"
        ? "text-success"
        : "text-foreground";

  return {
    amountTone,
    statusLabel: status === "success" ? null : statusMeta(status).label,
  };
}