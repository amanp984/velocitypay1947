/**
 * Screen / interface configuration for the customer-facing surfaces that the
 * admin can rearrange without code: Balance, History, the payment PIN popup,
 * the promotional banner, and scheduled transaction outcomes.
 *
 * Everything here is stored inside `app_settings.extras` so it persists
 * globally and syncs to every device through realtime.
 */

/* ── Promotional banner ─────────────────────────────────────────────── */
export type BannerSlide = {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  bg: string;
};

export type BannerConfig = {
  enabled: boolean;
  intervalMs: number;
  height: number;
  showOnBalance: boolean;
  showOnHistory: boolean;
  showOnDetails: boolean;
  slides: BannerSlide[];
};

export const DEFAULT_BANNER: BannerConfig = {
  enabled: true,
  intervalMs: 3000,
  height: 132,
  showOnBalance: true,
  showOnHistory: true,
  showOnDetails: true,
  slides: [
    { id: "s1", imageUrl: "", title: "Pay anyone, instantly", subtitle: "24x7 UPI transfers with zero charges", bg: "#1f6e57" },
    { id: "s2", imageUrl: "", title: "Scan & Pay", subtitle: "Any QR, any app, one tap", bg: "#0a4595" },
    { id: "s3", imageUrl: "", title: "Rewards on every payment", subtitle: "Collect scratch cards daily", bg: "#7a3ea8" },
  ],
};

/* ── Scheduled transactions ─────────────────────────────────────────── */
export type TxnOutcome = "success" | "pending" | "processing" | "failed";

export type ScheduledRule = {
  id: string;
  enabled: boolean;
  label: string;
  /** Optional matchers — empty means "any". */
  matchName: string;
  matchUpi: string;
  matchAccount: string;
  minAmount: number | null;
  maxAmount: number | null;
  /** Outcome forced on the next matching payment. */
  outcome: TxnOutcome;
  note: string;
  /** Apply only once, then auto-disable. */
  once: boolean;
};

export type ScheduledConfig = {
  enabled: boolean;
  rules: ScheduledRule[];
};

export const DEFAULT_SCHEDULED: ScheduledConfig = { enabled: false, rules: [] };

/* ── Interface templates ────────────────────────────────────────────── */
export const BALANCE_TEMPLATES = [
  { key: "b1", label: "Classic Card", hint: "Gradient balance card" },
  { key: "b2", label: "Minimal", hint: "Flat, borderless" },
  { key: "b3", label: "Statement", hint: "Bank statement look" },
  { key: "b4", label: "Dark Glass", hint: "Glassy dark panel" },
  { key: "b5", label: "Split", hint: "Balance + quick tiles" },
] as const;
export type BalanceTemplate = (typeof BALANCE_TEMPLATES)[number]["key"];

export const HISTORY_TEMPLATES = [
  { key: "h1", label: "Rows", hint: "Compact bank rows" },
  { key: "h2", label: "Cards", hint: "Separated cards" },
  { key: "h3", label: "Timeline", hint: "Grouped by date" },
  { key: "h4", label: "Bold", hint: "Large amounts" },
  { key: "h5", label: "Minimal", hint: "Text-first list" },
] as const;
export type HistoryTemplate = (typeof HISTORY_TEMPLATES)[number]["key"];

export const POPUP_TEMPLATES = [
  { key: "p1", label: "UPI Flow", hint: "Default packet animation" },
  { key: "p2", label: "Spinner", hint: "Clean ring loader" },
  { key: "p3", label: "Bank Sheet", hint: "Bottom sheet style" },
  { key: "p4", label: "Blurred", hint: "Frosted overlay" },
  { key: "p5", label: "Minimal Dots", hint: "Three dot pulse" },
] as const;
export type PopupTemplate = (typeof POPUP_TEMPLATES)[number]["key"];

export type SectionItem = { id: string; label: string; enabled: boolean };

export type ScreensConfig = {
  balanceTemplate: BalanceTemplate;
  historyTemplate: HistoryTemplate;
  popupTemplate: PopupTemplate;
  labels: {
    balanceTitle: string;
    balanceCardLabel: string;
    recentTitle: string;
    viewAll: string;
    manageAccounts: string;
    historyTitle: string;
    searchPlaceholder: string;
    moreDetails: string;
    lessDetails: string;
    popupWaitTitle: string;
    popupWaitSubtitle: string;
    popupSuccessTitle: string;
  };
  colors: {
    balanceFrom: string;
    balanceTo: string;
    balanceText: string;
    popupBg: string;
    popupAccent: string;
  };
  balanceSections: SectionItem[];
  historySections: SectionItem[];
};

export const DEFAULT_SCREENS: ScreensConfig = {
  balanceTemplate: "b1",
  historyTemplate: "h1",
  popupTemplate: "p1",
  labels: {
    balanceTitle: "Balance & History",
    balanceCardLabel: "Available Balance",
    recentTitle: "Recent Transactions",
    viewAll: "View all",
    manageAccounts: "Manage Accounts",
    historyTitle: "Transactions",
    searchPlaceholder: "Search contact",
    moreDetails: "More details",
    lessDetails: "Hide details",
    popupWaitTitle: "Please wait...",
    popupWaitSubtitle: "Do not close the app",
    popupSuccessTitle: "Payment Successful",
  },
  colors: {
    balanceFrom: "",
    balanceTo: "",
    balanceText: "",
    popupBg: "",
    popupAccent: "#1f6e57",
  },
  balanceSections: [
    { id: "balanceCard", label: "Balance card", enabled: true },
    { id: "banner", label: "Promo banner", enabled: true },
    { id: "manage", label: "Manage accounts link", enabled: true },
    { id: "recent", label: "Recent transactions", enabled: true },
  ],
  historySections: [
    { id: "search", label: "Search box", enabled: true },
    { id: "filters", label: "Filter chips", enabled: true },
    { id: "banner", label: "Promo banner", enabled: true },
    { id: "list", label: "Transaction list", enabled: true },
  ],
};

/* ── Normalizers (old rows still get new fields) ────────────────────── */
export function normalizeBanner(input?: Partial<BannerConfig> | null): BannerConfig {
  if (!input) return DEFAULT_BANNER;
  return {
    ...DEFAULT_BANNER,
    ...input,
    intervalMs: Math.max(1000, Number(input.intervalMs) || DEFAULT_BANNER.intervalMs),
    slides: Array.isArray(input.slides) ? input.slides : DEFAULT_BANNER.slides,
  };
}

export function normalizeScheduled(input?: Partial<ScheduledConfig> | null): ScheduledConfig {
  if (!input) return DEFAULT_SCHEDULED;
  return {
    enabled: input.enabled ?? false,
    rules: Array.isArray(input.rules) ? input.rules : [],
  };
}

function mergeSections(base: SectionItem[], input?: SectionItem[]): SectionItem[] {
  if (!Array.isArray(input) || input.length === 0) return base;
  const known = new Map(base.map((s) => [s.id, s]));
  const out: SectionItem[] = [];
  for (const s of input) {
    const b = known.get(s.id);
    if (!b) continue;
    out.push({ id: b.id, label: b.label, enabled: s.enabled ?? true });
    known.delete(s.id);
  }
  for (const rest of known.values()) out.push(rest);
  return out;
}

export function normalizeScreens(input?: Partial<ScreensConfig> | null): ScreensConfig {
  if (!input) return DEFAULT_SCREENS;
  return {
    balanceTemplate: (input.balanceTemplate as BalanceTemplate) || DEFAULT_SCREENS.balanceTemplate,
    historyTemplate: (input.historyTemplate as HistoryTemplate) || DEFAULT_SCREENS.historyTemplate,
    popupTemplate: (input.popupTemplate as PopupTemplate) || DEFAULT_SCREENS.popupTemplate,
    labels: { ...DEFAULT_SCREENS.labels, ...(input.labels ?? {}) },
    colors: { ...DEFAULT_SCREENS.colors, ...(input.colors ?? {}) },
    balanceSections: mergeSections(DEFAULT_SCREENS.balanceSections, input.balanceSections),
    historySections: mergeSections(DEFAULT_SCREENS.historySections, input.historySections),
  };
}

/* ── Status presentation helpers ────────────────────────────────────── */
export const STATUS_META: Record<string, { label: string; tone: string; dot: string }> = {
  success:    { label: "Success",    tone: "bg-success/10 text-success",           dot: "bg-success" },
  pending:    { label: "Pending",    tone: "bg-warning/10 text-warning",           dot: "bg-warning" },
  processing: { label: "Processing", tone: "bg-warning/10 text-warning",           dot: "bg-warning" },
  failed:     { label: "Failed",     tone: "bg-destructive/10 text-destructive",   dot: "bg-destructive" },
  incomplete: { label: "Incomplete", tone: "bg-warning/10 text-warning",           dot: "bg-warning" },
};

export function statusMeta(status: string) {
  return STATUS_META[status] ?? STATUS_META.pending;
}
