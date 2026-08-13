/**
 * Balance & History (B&H) interface designer model.
 *
 * Four fully independent presets. Each preset owns its own layout key,
 * styling, labels and section visibility, so switching presets swaps the
 * whole customer-facing Balance & History screen. Stored inside
 * `app_settings.extras.bhInt` so it applies globally to every device.
 *
 * Presentation only — no payment, history or transaction logic lives here.
 */
import { FONT_STACKS, SHADOWS, fontFamily } from "./trxn-int";

export { FONT_STACKS, SHADOWS, fontFamily };

export type BhPresetKey = "bh1" | "bh5" | "bh6" | "bh2" | "bh3" | "bh4";

export const BH_PRESET_KEYS: BhPresetKey[] = ["bh1", "bh5", "bh6", "bh2", "bh3", "bh4"];

export const BH_PRESETS: { key: BhPresetKey; label: string; hint: string }[] = [
  { key: "bh1", label: "B&H INT 1 — Current", hint: "Gradient hero card + compact rows" },
  { key: "bh5", label: "B&H INT 2 — Dark Transaction History", hint: "Dark, cashback banner, tabs, monthly groups" },
  { key: "bh6", label: "B&H INT 3 — Minimal Dark History", hint: "Big heading, statements button, monthly totals" },
  { key: "bh2", label: "B&H INT 4 — Statement", hint: "Bank statement — flat grouped rows" },
  { key: "bh3", label: "B&H INT 5 — Dark Glass", hint: "Dark glass panel + separated cards" },
  { key: "bh4", label: "B&H INT 6 — Timeline", hint: "Minimal text-first timeline" },
];


export type BhVisibilityKey =
  | "header"
  | "balanceCard"
  | "eyeToggle"
  | "accountLine"
  | "quickTiles"
  | "manageAccounts"
  | "banner"
  | "searchBar"
  | "filterChips"
  | "listTitle"
  | "avatar"
  | "bankLogo"
  | "statusBadge"
  | "dateTime"
  | "amount"
  | "utrLine"
  | "txnIdLine"
  | "directionIcon"
  | "directionText"
  | "senderBank"
  | "last4"
  | "monthGroups"
  | "monthTotals"
  | "tabs"
  | "statementsButton";

export const BH_VISIBILITY: { key: BhVisibilityKey; label: string }[] = [
  { key: "header", label: "Page header" },
  { key: "balanceCard", label: "Balance card" },
  { key: "eyeToggle", label: "Hide/show balance eye" },
  { key: "accountLine", label: "Bank + account line" },
  { key: "quickTiles", label: "Quick tiles" },
  { key: "manageAccounts", label: "Manage accounts link" },
  { key: "banner", label: "Promotional banner" },
  { key: "searchBar", label: "Search bar" },
  { key: "filterChips", label: "Filter chips" },
  { key: "listTitle", label: "Transactions title" },
  { key: "avatar", label: "Contact avatar" },
  { key: "bankLogo", label: "Bank logo" },
  { key: "statusBadge", label: "Status badge" },
  { key: "dateTime", label: "Date & time" },
  { key: "amount", label: "Amount" },
  { key: "utrLine", label: "UTR line" },
  { key: "txnIdLine", label: "Transaction ID line" },
  { key: "directionIcon", label: "Direction icon" },
  { key: "directionText", label: "“Money sent to / received from”" },
  { key: "senderBank", label: "Debited-from bank line" },
  { key: "last4", label: "Account last 4 digits" },
  { key: "monthGroups", label: "Monthly grouping" },
  { key: "monthTotals", label: "Monthly totals" },
  { key: "tabs", label: "Tabs row" },
  { key: "statementsButton", label: "My Statements button" },
];


export type BhStyle = {
  bg: string;
  headerBg: string;
  headerText: string;
  cardBg: string;
  textColor: string;
  mutedColor: string;
  accent: string;
  balanceFrom: string;
  balanceTo: string;
  balanceText: string;
  titleFont: string;
  bodyFont: string;
  titleSize: number;
  amountSize: number;
  bodySize: number;
  radius: number;
  shadow: keyof typeof SHADOWS;
  padding: number;
  spacing: number;
  rowGap: number;
  align: "left" | "center";
  avatarShape: "circle" | "rounded" | "square";
  badgeStyle: "soft" | "solid" | "outline" | "dot";
  chipStyle: "pill" | "square" | "soft";
  searchStyle: "rounded" | "outline" | "filled";
  bannerPosition: "top" | "belowBalance" | "bottom";
  listStyle: "rows" | "cards" | "timeline" | "minimal";
  animation: "none" | "fade" | "slide" | "pop";
  /* status colours */
  successColor: string;
  failedColor: string;
  pendingColor: string;
  processingColor: string;
  /* extra layout knobs used by all interfaces */
  headerHeight: number;
  rowHeight: number;
  padX: number;
  padY: number;
  nameSize: number;
  dateSize: number;
  statusSize: number;
  iconStyle: "circle" | "square" | "ring" | "plain";
  /** Optional promotional image URL shown in the interface banner area. */
  bannerImage: string;
};

export type BhLabels = {
  pageTitle: string;
  balanceLabel: string;
  listTitle: string;
  searchPlaceholder: string;
  manageAccounts: string;
  emptyText: string;
  quickTiles: string;
  tabPrimary: string;
  tabSecondary: string;
  bannerTitle: string;
  bannerSubtitle: string;
  statementsLabel: string;
  sentText: string;
  receivedText: string;
};


export type BhPreset = {
  layout: BhPresetKey;
  style: BhStyle;
  labels: BhLabels;
  visibility: Record<BhVisibilityKey, boolean>;
};

export type BhIntConfig = {
  enabled: boolean;
  active: BhPresetKey;
  presets: Record<BhPresetKey, BhPreset>;
};

const ALL_VISIBLE: Record<BhVisibilityKey, boolean> = BH_VISIBILITY.reduce(
  (acc, v) => ({ ...acc, [v.key]: true }),
  {} as Record<BhVisibilityKey, boolean>,
);

const BASE_LABELS: BhLabels = {
  pageTitle: "Balance & History",
  balanceLabel: "Available Balance",
  listTitle: "Transactions",
  searchPlaceholder: "Search contact",
  manageAccounts: "Manage Accounts",
  emptyText: "No transactions yet.",
  quickTiles: "Statement,Limits,Rewards",
  tabPrimary: "All Transactions",
  tabSecondary: "Pocket Money",
  bannerTitle: "Total Cashback",
  bannerSubtitle: "Earn up to ₹250 cashback every month",
  statementsLabel: "My Statements",
  sentText: "Money sent to",
  receivedText: "Money received from",
};

const BASE_STYLE: BhStyle = {
  bg: "#ffffff",
  headerBg: "#ffffff",
  headerText: "#0f172a",
  cardBg: "#ffffff",
  textColor: "#0f172a",
  mutedColor: "#64748b",
  accent: "#1f6e57",
  balanceFrom: "#1f6e57",
  balanceTo: "#0a4595",
  balanceText: "#ffffff",
  titleFont: "system",
  bodyFont: "system",
  titleSize: 18,
  amountSize: 30,
  bodySize: 13,
  radius: 20,
  shadow: "md",
  padding: 18,
  spacing: 16,
  rowGap: 12,
  align: "left",
  avatarShape: "circle",
  badgeStyle: "soft",
  chipStyle: "pill",
  searchStyle: "rounded",
  bannerPosition: "belowBalance",
  listStyle: "rows",
  animation: "fade",
  successColor: "#16a34a",
  failedColor: "#dc2626",
  pendingColor: "#d97706",
  processingColor: "#2563eb",
  headerHeight: 52,
  rowHeight: 14,
  padX: 16,
  padY: 12,
  nameSize: 14,
  dateSize: 11,
  statusSize: 10,
  iconStyle: "circle",
  bannerImage: "",
};

function preset(layout: BhPresetKey, style: Partial<BhStyle>, labels: Partial<BhLabels> = {}): BhPreset {
  return {
    layout,
    style: { ...BASE_STYLE, ...style },
    labels: { ...BASE_LABELS, ...labels },
    visibility: { ...ALL_VISIBLE },
  };
}

const DARK_STYLE: Partial<BhStyle> = {
  bg: "#08090c",
  headerBg: "#08090c",
  headerText: "#f8fafc",
  cardBg: "#14161b",
  textColor: "#f8fafc",
  mutedColor: "#94a3b8",
  accent: "#f97316",
  balanceFrom: "#14161b",
  balanceTo: "#14161b",
  balanceText: "#f8fafc",
};

export const DEFAULT_BH_INT: BhIntConfig = {
  enabled: true,
  active: "bh1",
  presets: {
    bh1: preset("bh1", { listStyle: "rows" }),
    bh5: preset(
      "bh5",
      {
        ...DARK_STYLE,
        radius: 20,
        shadow: "none",
        badgeStyle: "soft",
        chipStyle: "pill",
        searchStyle: "filled",
        titleSize: 18,
        amountSize: 26,
        nameSize: 15,
        rowHeight: 16,
        successColor: "#22c55e",
      },
      { pageTitle: "Transaction History", listTitle: "" },
    ),
    bh6: preset(
      "bh6",
      {
        ...DARK_STYLE,
        bg: "#000000",
        headerBg: "#000000",
        cardBg: "#0d0f14",
        accent: "#8b5cf6",
        radius: 18,
        shadow: "none",
        titleSize: 30,
        amountSize: 24,
        nameSize: 15,
        rowHeight: 16,
        searchStyle: "filled",
        iconStyle: "ring",
        successColor: "#22c55e",
      },
      { pageTitle: "History", listTitle: "" },
    ),

    bh2: preset(
      "bh2",
      {
        listStyle: "cards",
        bg: "#f6f7f9",
        cardBg: "#ffffff",
        balanceFrom: "#ffffff",
        balanceTo: "#ffffff",
        balanceText: "#0f172a",
        radius: 14,
        shadow: "none",
        accent: "#0a4595",
        amountSize: 28,
      },
      { pageTitle: "Account Statement", listTitle: "All Transactions" },
    ),
    bh3: preset(
      "bh3",
      {
        listStyle: "cards",
        bg: "#0b1220",
        headerBg: "#0b1220",
        headerText: "#f8fafc",
        cardBg: "#141d2f",
        textColor: "#f8fafc",
        mutedColor: "#94a3b8",
        accent: "#38bdf8",
        balanceFrom: "#1e293b",
        balanceTo: "#0f172a",
        balanceText: "#f8fafc",
        radius: 26,
        shadow: "lg",
        badgeStyle: "outline",
        chipStyle: "soft",
        searchStyle: "filled",
        align: "center",
      },
      { pageTitle: "Wallet", listTitle: "Activity" },
    ),
    bh4: preset(
      "bh4",
      {
        listStyle: "timeline",
        bg: "#ffffff",
        cardBg: "#ffffff",
        radius: 8,
        shadow: "none",
        titleSize: 22,
        amountSize: 34,
        padding: 12,
        spacing: 22,
        avatarShape: "square",
        badgeStyle: "dot",
        chipStyle: "square",
        searchStyle: "outline",
        bannerPosition: "bottom",
        balanceFrom: "#ffffff",
        balanceTo: "#ffffff",
        balanceText: "#0f172a",
      },
      { pageTitle: "History", listTitle: "Recent activity" },
    ),
  },
};

export function normalizeBhInt(input?: Partial<BhIntConfig> | null): BhIntConfig {
  if (!input) return DEFAULT_BH_INT;
  const keys: BhPresetKey[] = ["bh1", "bh2", "bh3", "bh4"];
  const presets = {} as Record<BhPresetKey, BhPreset>;
  for (const k of keys) {
    const d = DEFAULT_BH_INT.presets[k];
    const p = input.presets?.[k];
    presets[k] = {
      layout: (p?.layout as BhPresetKey) || d.layout,
      style: { ...d.style, ...(p?.style ?? {}) },
      labels: { ...d.labels, ...(p?.labels ?? {}) },
      visibility: { ...d.visibility, ...(p?.visibility ?? {}) },
    };
  }
  return {
    enabled: input.enabled ?? DEFAULT_BH_INT.enabled,
    active: keys.includes(input.active as BhPresetKey) ? (input.active as BhPresetKey) : "bh1",
    presets,
  };
}
