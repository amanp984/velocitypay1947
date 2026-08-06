/**
 * Post-payment RECEIPT designer model — 4 completely different success
 * receipt interfaces with independent styling, labels and visibility.
 * Stored in `app_settings.extras.receiptInt`. Presentation only.
 */
import { FONT_STACKS, SHADOWS, fontFamily } from "./trxn-int";

export { FONT_STACKS, SHADOWS, fontFamily };

export type ReceiptPresetKey = "r1" | "r2" | "r3" | "r4";

export const RECEIPT_PRESETS: { key: ReceiptPresetKey; label: string; hint: string }[] = [
  { key: "r1", label: "RECEIPT INT 1", hint: "Full-colour hero + amount card" },
  { key: "r2", label: "RECEIPT INT 2", hint: "Gold badge premium receipt" },
  { key: "r3", label: "RECEIPT INT 3", hint: "Clean white statement rows" },
  { key: "r4", label: "RECEIPT INT 4", hint: "Ticket stub with torn edge" },
];

export type ReceiptVisibilityKey =
  | "statusIcon"
  | "statusTitle"
  | "subtitle"
  | "amount"
  | "amountInWords"
  | "paidTo"
  | "receiverDetail"
  | "fromAccount"
  | "bankLogo"
  | "dateTime"
  | "txnId"
  | "utr"
  | "mode"
  | "note"
  | "poweredBy"
  | "footerText"
  | "shareButton"
  | "receiptButton"
  | "viewDetails"
  | "doneButton";

export const RECEIPT_VISIBILITY: { key: ReceiptVisibilityKey; label: string }[] = [
  { key: "statusIcon", label: "Status icon" },
  { key: "statusTitle", label: "Status title" },
  { key: "subtitle", label: "Subtitle" },
  { key: "amount", label: "Amount" },
  { key: "amountInWords", label: "Amount in words" },
  { key: "paidTo", label: "Paid to name" },
  { key: "receiverDetail", label: "Receiver UPI / account" },
  { key: "fromAccount", label: "From account" },
  { key: "bankLogo", label: "Bank logo" },
  { key: "dateTime", label: "Date & time" },
  { key: "txnId", label: "Transaction ID" },
  { key: "utr", label: "UPI reference (UTR)" },
  { key: "mode", label: "Payment mode" },
  { key: "note", label: "Note / remark" },
  { key: "poweredBy", label: "Powered-by strip" },
  { key: "footerText", label: "Footer text" },
  { key: "shareButton", label: "Share button" },
  { key: "receiptButton", label: "Receipt button" },
  { key: "viewDetails", label: "View details link" },
  { key: "doneButton", label: "Done button" },
];

export type ReceiptStyle = {
  bg: string;
  heroBg: string;
  heroText: string;
  cardBg: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  iconBg: string;
  iconColor: string;
  titleFont: string;
  bodyFont: string;
  titleSize: number;
  amountSize: number;
  bodySize: number;
  radius: number;
  shadow: keyof typeof SHADOWS;
  padding: number;
  spacing: number;
  align: "left" | "center";
  iconSize: number;
  iconShape: "circle" | "rounded" | "square";
  buttonStyle: "solid" | "outline" | "soft" | "pill";
  buttonColor: string;
  buttonTextColor: string;
  animation: "none" | "fade" | "pop" | "slide";
};

export type ReceiptLabels = {
  statusTitle: string;
  subtitle: string;
  paidToLabel: string;
  fromLabel: string;
  txnIdLabel: string;
  utrLabel: string;
  modeLabel: string;
  modeValue: string;
  dateLabel: string;
  shareLabel: string;
  receiptLabel: string;
  detailsLabel: string;
  doneLabel: string;
  footerText: string;
};

export type ReceiptPreset = {
  layout: ReceiptPresetKey;
  style: ReceiptStyle;
  labels: ReceiptLabels;
  visibility: Record<ReceiptVisibilityKey, boolean>;
};

export type ReceiptIntConfig = {
  enabled: boolean;
  active: ReceiptPresetKey;
  presets: Record<ReceiptPresetKey, ReceiptPreset>;
};

const ALL_VISIBLE = RECEIPT_VISIBILITY.reduce(
  (acc, v) => ({ ...acc, [v.key]: true }),
  {} as Record<ReceiptVisibilityKey, boolean>,
);

const BASE_LABELS: ReceiptLabels = {
  statusTitle: "Payment Successful",
  subtitle: "Money transferred instantly",
  paidToLabel: "To",
  fromLabel: "From",
  txnIdLabel: "Transaction ID",
  utrLabel: "UPI Reference",
  modeLabel: "Mode",
  modeValue: "UPI Instant",
  dateLabel: "Date & Time",
  shareLabel: "Share",
  receiptLabel: "Receipt",
  detailsLabel: "View Details",
  doneLabel: "Done",
  footerText: "Powered by UPI",
};

const BASE_STYLE: ReceiptStyle = {
  bg: "#1f6e57",
  heroBg: "#1f6e57",
  heroText: "#ffffff",
  cardBg: "#175044",
  textColor: "#ffffff",
  mutedColor: "#d7e5df",
  accent: "#ffffff",
  iconBg: "#ffffff",
  iconColor: "#1f6e57",
  titleFont: "system",
  bodyFont: "system",
  titleSize: 20,
  amountSize: 36,
  bodySize: 13,
  radius: 24,
  shadow: "md",
  padding: 20,
  spacing: 16,
  align: "center",
  iconSize: 76,
  iconShape: "circle",
  buttonStyle: "outline",
  buttonColor: "#ffffff",
  buttonTextColor: "#1f6e57",
  animation: "pop",
};

function preset(
  layout: ReceiptPresetKey,
  style: Partial<ReceiptStyle>,
  labels: Partial<ReceiptLabels> = {},
): ReceiptPreset {
  return {
    layout,
    style: { ...BASE_STYLE, ...style },
    labels: { ...BASE_LABELS, ...labels },
    visibility: { ...ALL_VISIBLE },
  };
}

export const DEFAULT_RECEIPT_INT: ReceiptIntConfig = {
  enabled: true,
  active: "r1",
  presets: {
    r1: preset("r1", {}),
    r2: preset(
      "r2",
      {
        bg: "#0e1726",
        heroBg: "#0e1726",
        heroText: "#f8fafc",
        cardBg: "#18233a",
        textColor: "#f8fafc",
        mutedColor: "#9aa8bf",
        accent: "#d9b46a",
        iconBg: "#d9b46a",
        iconColor: "#0e1726",
        radius: 22,
        shadow: "lg",
        amountSize: 40,
        buttonStyle: "soft",
        buttonColor: "#d9b46a",
        buttonTextColor: "#0e1726",
      },
      { statusTitle: "Payment Complete", subtitle: "Your transfer was successful" },
    ),
    r3: preset(
      "r3",
      {
        bg: "#ffffff",
        heroBg: "#ffffff",
        heroText: "#0f172a",
        cardBg: "#f4f6f8",
        textColor: "#0f172a",
        mutedColor: "#64748b",
        accent: "#16a34a",
        iconBg: "#e8f7ee",
        iconColor: "#16a34a",
        radius: 16,
        shadow: "none",
        amountSize: 32,
        align: "left",
        buttonStyle: "outline",
        buttonColor: "#0f172a",
        buttonTextColor: "#0f172a",
        animation: "fade",
      },
      { statusTitle: "Transfer Successful", subtitle: "Receipt of your payment" },
    ),
    r4: preset(
      "r4",
      {
        bg: "#f2efe6",
        heroBg: "#f2efe6",
        heroText: "#22201b",
        cardBg: "#ffffff",
        textColor: "#22201b",
        mutedColor: "#7c766a",
        accent: "#c2410c",
        iconBg: "#ffe9dd",
        iconColor: "#c2410c",
        radius: 10,
        shadow: "md",
        amountSize: 34,
        iconShape: "rounded",
        buttonStyle: "pill",
        buttonColor: "#c2410c",
        buttonTextColor: "#ffffff",
        animation: "slide",
      },
      { statusTitle: "Paid", subtitle: "Keep this stub for your records" },
    ),
  },
};

export function normalizeReceiptInt(input?: Partial<ReceiptIntConfig> | null): ReceiptIntConfig {
  if (!input) return DEFAULT_RECEIPT_INT;
  const keys: ReceiptPresetKey[] = ["r1", "r2", "r3", "r4"];
  const presets = {} as Record<ReceiptPresetKey, ReceiptPreset>;
  for (const k of keys) {
    const d = DEFAULT_RECEIPT_INT.presets[k];
    const p = input.presets?.[k];
    presets[k] = {
      layout: (p?.layout as ReceiptPresetKey) || d.layout,
      style: { ...d.style, ...(p?.style ?? {}) },
      labels: { ...d.labels, ...(p?.labels ?? {}) },
      visibility: { ...d.visibility, ...(p?.visibility ?? {}) },
    };
  }
  return {
    enabled: input.enabled ?? DEFAULT_RECEIPT_INT.enabled,
    active: keys.includes(input.active as ReceiptPresetKey) ? (input.active as ReceiptPresetKey) : "r1",
    presets,
  };
}
