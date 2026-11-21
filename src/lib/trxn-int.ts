/**
 * TRXN INT — Transaction Interface Designer configuration.
 *
 * Purely presentational: controls how the Transaction Details / Receipt
 * screen is rendered. Never touches payment logic, history logic, UTR
 * generation, bank mapping or transaction data.
 *
 * Stored in `app_settings.extras.trxnInt` so it persists globally.
 */

export type TrxnIntPresetKey = "int1" | "int2" | "int3" | "int4" | "int5" | "int6" | "int7" | "int8";

export const TRXN_INT_PRESETS: {
  key: TrxnIntPresetKey;
  label: string;
  hint: string;
  ready: boolean;
}[] = [
  { key: "int1", label: "INT 1", hint: "Compact statement (Niyo style)", ready: true },
  { key: "int2", label: "INT 2", hint: "Status timeline details", ready: true },
  { key: "int3", label: "INT 3", hint: "BHIM success receipt", ready: true },
  { key: "int4", label: "INT 4", hint: "Minimal (Clean)", ready: true },
  { key: "int5", label: "INT 5", hint: "Card (Modern)", ready: true },
  { key: "int6", label: "INT 6", hint: "Timeline (Progress)", ready: true },
  { key: "int7", label: "INT 7", hint: "Classic (Paytm-style)", ready: true },
  { key: "int8", label: "INT 8", hint: "Dark (Premium)", ready: true },
];

/* ── Visibility switches ─────────────────────────────────────────────── */
export type TrxnIntVisibilityKey =
  | "receiverName"
  | "receiverBank"
  | "receiverLogo"
  | "receiverAccount"
  | "senderBank"
  | "senderLogo"
  | "senderAccount"
  | "amount"
  | "amountInWords"
  | "date"
  | "time"
  | "status"
  | "paymentMode"
  | "utr"
  | "bankingName"
  | "remarks"
  | "promoBanner"
  | "shareButton"
  | "raiseComplaint"
  | "homeButton"
  | "splitExpense"
  | "viewBalance"
  | "needHelp"
  | "poweredBy"
  | "moreDetails"
  | "footer";

export const TRXN_INT_VISIBILITY: { key: TrxnIntVisibilityKey; label: string }[] = [
  { key: "receiverName", label: "Receiver Name" },
  { key: "receiverBank", label: "Receiver Bank" },
  { key: "receiverLogo", label: "Receiver Logo" },
  { key: "receiverAccount", label: "Receiver Account" },
  { key: "senderBank", label: "Sender Bank" },
  { key: "senderLogo", label: "Sender Logo" },
  { key: "senderAccount", label: "Sender Account" },
  { key: "amount", label: "Amount" },
  { key: "amountInWords", label: "Amount in Words" },
  { key: "date", label: "Date" },
  { key: "time", label: "Time" },
  { key: "status", label: "Status" },
  { key: "paymentMode", label: "Payment Mode" },
  { key: "utr", label: "UTR" },
  { key: "bankingName", label: "Banking Name" },
  { key: "remarks", label: "Remarks" },
  { key: "promoBanner", label: "Promotion Banner" },
  { key: "shareButton", label: "Share Button" },
  { key: "raiseComplaint", label: "Raise Complaint" },
  { key: "homeButton", label: "Home Button" },
  { key: "splitExpense", label: "Split Expense" },
  { key: "viewBalance", label: "View Balance" },
  { key: "needHelp", label: "Need Help" },
  { key: "poweredBy", label: "Powered By" },
  { key: "moreDetails", label: "More Details section" },
  { key: "footer", label: "Footer" },
];

/* ── Style ───────────────────────────────────────────────────────────── */
export type TrxnIntStyle = {
  bg: string;
  headerBg: string;
  cardBg: string;
  textColor: string;
  mutedColor: string;
  accent: string;

  amountFont: string; // css font-family stack
  titleFont: string;
  amountSize: number; // px
  titleSize: number; // px
  bodySize: number; // px

  radius: number; // px
  shadow: "none" | "sm" | "md" | "lg";

  iconStyle: "solid" | "soft" | "outline";
  successIcon: string;
  failedIcon: string;
  pendingIcon: string;
  processingIcon: string;

  logoSize: number; // px
  logoPosition: "left" | "right" | "top";
  receiverAlign: "left" | "center" | "right";
  senderAlign: "left" | "center" | "right";

  buttonStyle: "solid" | "outline" | "pill";
  buttonColor: string;
  buttonTextColor: string;

  copyStyle: "icon" | "chip" | "text";

  spacing: number; // gap between blocks, px
  padding: number; // card padding, px
  margin: number; // horizontal page margin, px

  footerText: string;
  poweredByText: string;
  moreDetailsDefaultOpen: boolean;
};

export type TrxnIntPreset = {
  style: TrxnIntStyle;
  visibility: Record<TrxnIntVisibilityKey, boolean>;
};

export type FailedPresetKey = "failed1" | "failed2" | "failed3" | "failed4" | "failed5" | "failed6";
export type FailedLayoutKind = "minimal" | "timeline" | "receipt" | "incomplete" | "bank-response" | "compact";
export type FailedElementKey = "status" | "amount" | "recipient" | "sender" | "reference" | "actions" | "details";
export type FailedVisibilityKey =
  | "status" | "amount" | "dateTime" | "recipientName" | "recipientBank" | "recipientAccount"
  | "senderBank" | "senderAccount" | "transactionId" | "reference" | "paymentMethod"
  | "reason" | "remarks" | "moreDetails" | "retry" | "viewHistory" | "viewDetails" | "support";

export type FailedTrxnIntPreset = {
  layout: FailedLayoutKind;
  style: TrxnIntStyle;
  visibility: Record<FailedVisibilityKey, boolean>;
  positions: Record<FailedElementKey, { x: number; y: number }>;
};

export const FAILED_TRXN_INT_PRESETS: { key: FailedPresetKey; label: string; layout: FailedLayoutKind }[] = [
  { key: "failed1", label: "Failed INT 1 — Minimal Red", layout: "minimal" },
  { key: "failed2", label: "Failed INT 2 — Timeline Failure", layout: "timeline" },
  { key: "failed3", label: "Failed INT 3 — Detailed Receipt", layout: "receipt" },
  { key: "failed4", label: "Failed INT 4 — Incomplete Transaction", layout: "incomplete" },
  { key: "failed5", label: "Failed INT 5 — Bank Response Error", layout: "bank-response" },
  { key: "failed6", label: "Failed INT 6 — Compact Failure Card", layout: "compact" },
];

export const FAILED_TRXN_INT_VISIBILITY: { key: FailedVisibilityKey; label: string }[] = [
  { key: "status", label: "Status" },
  { key: "amount", label: "Amount" },
  { key: "dateTime", label: "Date and time" },
  { key: "recipientName", label: "Recipient name" },
  { key: "recipientBank", label: "Recipient bank" },
  { key: "recipientAccount", label: "Masked account / UPI ID" },
  { key: "senderBank", label: "Debited-from bank" },
  { key: "senderAccount", label: "Debited-from account" },
  { key: "transactionId", label: "Transaction ID" },
  { key: "reference", label: "UTR / reference" },
  { key: "paymentMethod", label: "Payment method" },
  { key: "reason", label: "Failure reason" },
  { key: "remarks", label: "Remarks" },
  { key: "moreDetails", label: "Expandable More Details" },
  { key: "retry", label: "Try Again" },
  { key: "viewHistory", label: "View History" },
  { key: "viewDetails", label: "View Details" },
  { key: "support", label: "Contact Support" },
];

export type TrxnIntConfig = {
  /** When off, the legacy details screen is used. */
  enabled: boolean;
  active: TrxnIntPresetKey;
  presets: Record<TrxnIntPresetKey, TrxnIntPreset>;
  activeFailed: FailedPresetKey;
  failedPresets: Record<FailedPresetKey, FailedTrxnIntPreset>;
};

export const FONT_STACKS: { key: string; label: string; family: string }[] = [
  { key: "inherit", label: "App default", family: "inherit" },
  { key: "jakarta", label: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { key: "roboto", label: "Roboto", family: "'Roboto', system-ui, sans-serif" },
  { key: "mono", label: "Monospace", family: "ui-monospace, SFMono-Regular, Menlo, monospace" },
  { key: "serif", label: "Serif", family: "Georgia, 'Times New Roman', serif" },
];

export const SUCCESS_ICONS = ["check", "circle-check", "badge-check", "shield-check", "party"];
export const FAILED_ICONS = ["x", "circle-x", "alert-triangle", "ban", "shield-x"];
export const PENDING_ICONS = ["clock", "hourglass", "loader", "circle-dashed", "timer"];
export const PROCESSING_ICONS = ["loader", "refresh", "rotate", "activity", "arrow-lr"];

export const SHADOWS: Record<TrxnIntStyle["shadow"], string> = {
  none: "none",
  sm: "0 1px 3px rgba(0,0,0,.06)",
  md: "0 4px 14px rgba(0,0,0,.08)",
  lg: "0 12px 30px rgba(0,0,0,.14)",
};

const ALL_VISIBLE = (over: Partial<Record<TrxnIntVisibilityKey, boolean>> = {}) => {
  const out = {} as Record<TrxnIntVisibilityKey, boolean>;
  for (const v of TRXN_INT_VISIBILITY) out[v.key] = true;
  return { ...out, ...over };
};

const BASE_STYLE: TrxnIntStyle = {
  bg: "#f6f7f9",
  headerBg: "#ffffff",
  cardBg: "#ffffff",
  textColor: "#101418",
  mutedColor: "#6b7280",
  accent: "#0f9d76",

  amountFont: "inherit",
  titleFont: "inherit",
  amountSize: 34,
  titleSize: 16,
  bodySize: 13,

  radius: 18,
  shadow: "sm",

  iconStyle: "soft",
  successIcon: "circle-check",
  failedIcon: "circle-x",
  pendingIcon: "clock",
  processingIcon: "loader",

  logoSize: 40,
  logoPosition: "left",
  receiverAlign: "left",
  senderAlign: "left",

  buttonStyle: "solid",
  buttonColor: "#0f9d76",
  buttonTextColor: "#ffffff",

  copyStyle: "icon",

  spacing: 14,
  padding: 16,
  margin: 16,

  footerText: "This is a system generated receipt.",
  poweredByText: "Powered by UPI",
  moreDetailsDefaultOpen: false,
};

const FAILED_VISIBILITY_DEFAULTS: Record<FailedVisibilityKey, boolean> = {
  status: true,
  amount: true,
  dateTime: true,
  recipientName: true,
  recipientBank: true,
  recipientAccount: true,
  senderBank: true,
  senderAccount: true,
  transactionId: true,
  reference: true,
  paymentMethod: true,
  reason: true,
  remarks: true,
  moreDetails: true,
  retry: true,
  viewHistory: true,
  viewDetails: true,
  support: true,
};

const FAILED_ELEMENT_KEYS: FailedElementKey[] = ["status", "amount", "recipient", "sender", "reference", "actions", "details"];
const failedPositions = (): Record<FailedElementKey, { x: number; y: number }> =>
  Object.fromEntries(FAILED_ELEMENT_KEYS.map((key) => [key, { x: 0, y: 0 }])) as Record<FailedElementKey, { x: number; y: number }>;

function failedPreset(
  layout: FailedLayoutKind,
  style: Partial<TrxnIntStyle>,
): FailedTrxnIntPreset {
  return {
    layout,
    style: { ...BASE_STYLE, ...style },
    visibility: { ...FAILED_VISIBILITY_DEFAULTS },
    positions: failedPositions(),
  };
}

export const DEFAULT_FAILED_TRXN_INT_PRESETS: Record<FailedPresetKey, FailedTrxnIntPreset> = {
  failed1: failedPreset("minimal", {
    bg: "#fff7f6", headerBg: "#b42318", cardBg: "#ffffff", textColor: "#241a19", mutedColor: "#746563", accent: "#b42318",
    amountSize: 32, titleSize: 18, bodySize: 13, radius: 10, shadow: "sm", iconStyle: "solid", failedIcon: "circle-x", spacing: 14, padding: 16,
  }),
  failed2: failedPreset("timeline", {
    bg: "#fff9f1", headerBg: "#ffffff", cardBg: "#ffffff", textColor: "#27211b", mutedColor: "#766c5f", accent: "#bd3d30",
    amountSize: 34, titleSize: 18, bodySize: 13, radius: 14, shadow: "sm", iconStyle: "outline", failedIcon: "alert-triangle", spacing: 18, padding: 18,
  }),
  failed3: failedPreset("receipt", {
    bg: "#f4f5f7", headerBg: "#8f1d18", cardBg: "#ffffff", textColor: "#171a1e", mutedColor: "#68717b", accent: "#a9231d",
    amountSize: 36, titleSize: 17, bodySize: 13, radius: 8, shadow: "md", iconStyle: "soft", failedIcon: "shield-x", spacing: 12, padding: 20,
  }),
  failed4: failedPreset("incomplete", {
    bg: "#fff9eb", headerBg: "#fff3d6", cardBg: "#ffffff", textColor: "#282319", mutedColor: "#756a54", accent: "#ad6b00",
    amountSize: 34, titleSize: 19, bodySize: 13, radius: 16, shadow: "sm", iconStyle: "soft", failedIcon: "clock", spacing: 16, padding: 18,
  }),
  failed5: failedPreset("bank-response", {
    bg: "#f5f6f8", headerBg: "#ffffff", cardBg: "#ffffff", textColor: "#1c2026", mutedColor: "#69717c", accent: "#b42318",
    amountSize: 30, titleSize: 18, bodySize: 13, radius: 6, shadow: "none", iconStyle: "outline", failedIcon: "ban", spacing: 14, padding: 18,
  }),
  failed6: failedPreset("compact", {
    bg: "#fff7f6", headerBg: "#ffffff", cardBg: "#ffffff", textColor: "#241a19", mutedColor: "#746563", accent: "#b42318",
    amountSize: 28, titleSize: 16, bodySize: 12, radius: 12, shadow: "sm", iconStyle: "solid", failedIcon: "x", spacing: 10, padding: 12,
  }),
};

function normalizeFailedPreset(
  input: Partial<FailedTrxnIntPreset> | undefined,
  fallback: FailedTrxnIntPreset,
): FailedTrxnIntPreset {
  const positions = {} as Record<FailedElementKey, { x: number; y: number }>;
  for (const key of FAILED_ELEMENT_KEYS) {
    const position = input?.positions?.[key];
    const x = typeof position?.x === "number" && Number.isFinite(position.x) ? position.x : 0;
    const y = typeof position?.y === "number" && Number.isFinite(position.y) ? position.y : 0;
    positions[key] = { x: Math.max(-96, Math.min(96, x)), y: Math.max(-96, Math.min(96, y)) };
  }
  const visibility = { ...fallback.visibility, ...(input?.visibility ?? {}) };
  visibility.status = true;
  visibility.amount = true;
  return {
    layout: fallback.layout,
    style: { ...fallback.style, ...(input?.style ?? {}) },
    visibility,
    positions,
  };
}

export const DEFAULT_TRXN_INT: TrxnIntConfig = {
  enabled: true,
  active: "int1",
  activeFailed: "failed1",
  failedPresets: DEFAULT_FAILED_TRXN_INT_PRESETS,
  presets: {
    int1: {
      style: {
        ...BASE_STYLE,
        bg: "#ffffff",
        headerBg: "#ffffff",
        cardBg: "#f4f5f7",
        accent: "#12b886",
        amountSize: 30,
        radius: 14,
        shadow: "none",
        receiverAlign: "left",
        logoSize: 44,
      },
      visibility: ALL_VISIBLE({
        promoBanner: false,
        splitExpense: false,
        homeButton: false,
        raiseComplaint: false,
        amountInWords: false,
      }),
    },
    int2: {
      style: {
        ...BASE_STYLE,
        bg: "#ffffff",
        headerBg: "#ffffff",
        cardBg: "#ffffff",
        accent: "#00a06b",
        amountSize: 36,
        radius: 0,
        shadow: "none",
        moreDetailsDefaultOpen: true,
      },
      visibility: ALL_VISIBLE({
        promoBanner: false,
        splitExpense: false,
        homeButton: false,
      }),
    },
    int3: {
      style: {
        ...BASE_STYLE,
        bg: "#f2f3f5",
        headerBg: "#1a7f43",
        cardBg: "#ffffff",
        textColor: "#101418",
        accent: "#ef6c00",
        buttonColor: "#f26a1b",
        amountSize: 40,
        radius: 22,
        shadow: "sm",
        successIcon: "badge-check",
        iconStyle: "solid",
      },
      visibility: ALL_VISIBLE({ promoBanner: false }),
    },
    int4: {
      style: { ...BASE_STYLE, bg: "#ffffff", headerBg: "#ffffff", cardBg: "#ffffff", accent: "#15803d", amountSize: 34, radius: 4, shadow: "none", spacing: 12, padding: 14, margin: 16, buttonStyle: "outline" },
      visibility: ALL_VISIBLE({ promoBanner: false, splitExpense: false, poweredBy: false }),
    },
    int5: {
      style: { ...BASE_STYLE, bg: "#f1f5f9", headerBg: "#07834e", cardBg: "#ffffff", textColor: "#111827", accent: "#0756c9", amountSize: 38, radius: 20, shadow: "md", spacing: 16, padding: 18, margin: 14, buttonStyle: "pill", buttonColor: "#0756c9" },
      visibility: ALL_VISIBLE({ promoBanner: false }),
    },
    int6: {
      style: { ...BASE_STYLE, bg: "#f8fafc", headerBg: "#ffffff", cardBg: "#eef8f2", accent: "#07834e", amountSize: 32, radius: 12, shadow: "none", spacing: 18, padding: 16, margin: 16, moreDetailsDefaultOpen: true },
      visibility: ALL_VISIBLE({ promoBanner: false, splitExpense: false }),
    },
    int7: {
      style: { ...BASE_STYLE, bg: "#ffffff", headerBg: "#16823d", cardBg: "#ffffff", accent: "#174ea6", buttonColor: "#ffffff", buttonTextColor: "#174ea6", amountSize: 36, radius: 6, shadow: "none", spacing: 16, padding: 18, margin: 16, buttonStyle: "outline" },
      visibility: ALL_VISIBLE({ promoBanner: false, splitExpense: false }),
    },
    int8: {
      style: { ...BASE_STYLE, bg: "#101112", headerBg: "#101112", cardBg: "#1b1d1f", textColor: "#f5f5f5", mutedColor: "#a7adb2", accent: "#21c982", buttonColor: "#0877ee", amountSize: 38, radius: 16, shadow: "md", spacing: 16, padding: 16, margin: 14, buttonStyle: "pill" },
      visibility: ALL_VISIBLE({ promoBanner: false }),
    },
  },
};

export function normalizeTrxnInt(input?: Partial<TrxnIntConfig> | null): TrxnIntConfig {
  if (!input) return DEFAULT_TRXN_INT;
  const keys: TrxnIntPresetKey[] = ["int1", "int2", "int3", "int4", "int5", "int6", "int7", "int8"];
  const failedKeys = FAILED_TRXN_INT_PRESETS.map((preset) => preset.key);
  const presets = {} as Record<TrxnIntPresetKey, TrxnIntPreset>;
  for (const k of keys) {
    const d = DEFAULT_TRXN_INT.presets[k];
    const p = input.presets?.[k];
    presets[k] = {
      style: { ...d.style, ...(p?.style ?? {}) },
      visibility: { ...d.visibility, ...(p?.visibility ?? {}) },
    };
  }
  const active = keys.includes(input.active as TrxnIntPresetKey)
    ? (input.active as TrxnIntPresetKey)
    : DEFAULT_TRXN_INT.active;
  const failedPresets = {} as Record<FailedPresetKey, FailedTrxnIntPreset>;
  for (const key of failedKeys) {
    failedPresets[key] = normalizeFailedPreset(input.failedPresets?.[key], DEFAULT_FAILED_TRXN_INT_PRESETS[key]);
  }
  const activeFailed = failedKeys.includes(input.activeFailed as FailedPresetKey)
    ? (input.activeFailed as FailedPresetKey)
    : DEFAULT_TRXN_INT.activeFailed;
  return { enabled: input.enabled ?? true, active, presets, activeFailed, failedPresets };
}

export function fontFamily(key: string) {
  return FONT_STACKS.find((f) => f.key === key)?.family ?? key ?? "inherit";
}
