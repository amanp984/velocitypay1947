/**
 * Success screen configuration: template preset + per-section visibility.
 * Owned by app_settings.extras.successConfig and edited via the Admin Panel.
 */

export type SuccessTemplate =
  | "interface1"
  | "interface2"
  | "interface3"
  | "interface4"
  | "interface5";

export type SuccessSectionKey =
  | "paidTo"
  | "fromAccount"
  | "amount"
  | "dateTime"
  | "receiverDetails"
  | "utr"
  | "raiseComplaint"
  | "shareButton"
  | "payAgain"
  | "viewBalance";

export type SuccessConfig = {
  template: SuccessTemplate;
  sections: Record<SuccessSectionKey, boolean>;
};

export const SUCCESS_TEMPLATES: {
  key: SuccessTemplate;
  label: string;
  hint: string;
}[] = [
  { key: "interface1", label: "Interface 1", hint: "Current (FreedomPay)" },
  { key: "interface2", label: "Interface 2", hint: "PhonePe style" },
  { key: "interface3", label: "Interface 3", hint: "Navi style" },
  { key: "interface4", label: "Interface 4", hint: "Google Pay style" },
  { key: "interface5", label: "Interface 5", hint: "Custom minimal" },
];

export const SUCCESS_SECTIONS: { key: SuccessSectionKey; label: string }[] = [
  { key: "paidTo", label: "Paid To" },
  { key: "fromAccount", label: "From Account" },
  { key: "amount", label: "Amount" },
  { key: "dateTime", label: "Date & Time" },
  { key: "receiverDetails", label: "Receiver Details" },
  { key: "utr", label: "UTR" },
  { key: "raiseComplaint", label: "Raise Complaint" },
  { key: "shareButton", label: "Share Button" },
  { key: "payAgain", label: "Pay Again" },
  { key: "viewBalance", label: "View Balance" },
];

export const DEFAULT_SUCCESS_CONFIG: SuccessConfig = {
  template: "interface1",
  sections: {
    paidTo: true,
    fromAccount: true,
    amount: true,
    dateTime: true,
    receiverDetails: true,
    utr: true,
    raiseComplaint: true,
    shareButton: true,
    payAgain: true,
    viewBalance: true,
  },
};

export function normalizeSuccessConfig(
  input: Partial<SuccessConfig> | undefined | null,
): SuccessConfig {
  const t = (input?.template ?? "interface1") as SuccessTemplate;
  const validTemplates: SuccessTemplate[] = [
    "interface1",
    "interface2",
    "interface3",
    "interface4",
    "interface5",
  ];
  return {
    template: validTemplates.includes(t) ? t : "interface1",
    sections: {
      ...DEFAULT_SUCCESS_CONFIG.sections,
      ...(input?.sections ?? {}),
    },
  };
}
