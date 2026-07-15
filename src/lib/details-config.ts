/**
 * Transaction Details (Receipt) screen configuration:
 * template preset + per-section visibility.
 * Stored on app_settings.extras.detailsConfig.
 */

export type DetailsTemplate =
  | "interface1"
  | "interface2"
  | "interface3"
  | "interface4"
  | "interface5";

export type DetailsSectionKey =
  | "header"
  | "amount"
  | "amountInWords"
  | "status"
  | "paidToChip"
  | "receiverName"
  | "receiverBank"
  | "receiverAccount"
  | "senderBank"
  | "senderAccount"
  | "date"
  | "time"
  | "utr"
  | "paymentMode"
  | "viewBalance"
  | "payAgain"
  | "shareButton"
  | "raiseComplaint"
  | "footer";

export type DetailsConfig = {
  template: DetailsTemplate;
  sections: Record<DetailsSectionKey, boolean>;
};

export const DETAILS_TEMPLATES: {
  key: DetailsTemplate;
  label: string;
  hint: string;
}[] = [
  { key: "interface1", label: "Interface 1", hint: "Current (FreedomPay)" },
  { key: "interface2", label: "Interface 2", hint: "PhonePe style" },
  { key: "interface3", label: "Interface 3", hint: "Google Pay style" },
  { key: "interface4", label: "Interface 4", hint: "Navi style" },
  { key: "interface5", label: "Interface 5", hint: "Custom minimal" },
];

export const DETAILS_SECTIONS: { key: DetailsSectionKey; label: string }[] = [
  { key: "header", label: "Header" },
  { key: "amount", label: "Amount" },
  { key: "amountInWords", label: "Amount in Words" },
  { key: "status", label: "Status" },
  { key: "paidToChip", label: "Paid To Chip" },
  { key: "receiverName", label: "Receiver Name" },
  { key: "receiverBank", label: "Receiver Bank" },
  { key: "receiverAccount", label: "Receiver Account" },
  { key: "senderBank", label: "Sender Bank" },
  { key: "senderAccount", label: "Sender Account" },
  { key: "date", label: "Date" },
  { key: "time", label: "Time" },
  { key: "utr", label: "UTR" },
  { key: "paymentMode", label: "Payment Mode" },
  { key: "viewBalance", label: "View Balance" },
  { key: "payAgain", label: "Pay Again" },
  { key: "shareButton", label: "Share Button" },
  { key: "raiseComplaint", label: "Raise Complaint" },
  { key: "footer", label: "Footer" },
];

export const DEFAULT_DETAILS_CONFIG: DetailsConfig = {
  template: "interface1",
  sections: {
    header: true,
    amount: true,
    amountInWords: true,
    status: true,
    paidToChip: true,
    receiverName: true,
    receiverBank: true,
    receiverAccount: true,
    senderBank: true,
    senderAccount: true,
    date: true,
    time: true,
    utr: true,
    paymentMode: true,
    viewBalance: true,
    payAgain: true,
    shareButton: true,
    raiseComplaint: true,
    footer: true,
  },
};

export function normalizeDetailsConfig(
  input: Partial<DetailsConfig> | undefined | null,
): DetailsConfig {
  const valid: DetailsTemplate[] = [
    "interface1",
    "interface2",
    "interface3",
    "interface4",
    "interface5",
  ];
  const t = (input?.template ?? "interface1") as DetailsTemplate;
  return {
    template: valid.includes(t) ? t : "interface1",
    sections: {
      ...DEFAULT_DETAILS_CONFIG.sections,
      ...(input?.sections ?? {}),
    },
  };
}

/** Per-template palette used by the details renderer. */
export const DETAILS_THEMES: Record<
  DetailsTemplate,
  { headerBg: string; amountColor: string; accent: string; chipBg: string }
> = {
  interface1: { headerBg: "#dff1e6", amountColor: "#0b1a12", accent: "#1f6e57", chipBg: "#ffffff" },
  interface2: { headerBg: "#5f259f", amountColor: "#ffffff", accent: "#5f259f", chipBg: "rgba(255,255,255,.15)" },
  interface3: { headerBg: "#e8f0fe", amountColor: "#1a73e8", accent: "#1a73e8", chipBg: "#ffffff" },
  interface4: { headerBg: "#f4f0ff", amountColor: "#111111", accent: "#5c33ff", chipBg: "#ffffff" },
  interface5: { headerBg: "#ffffff", amountColor: "#111111", accent: "#111111", chipBg: "#f4f4f5" },
};
