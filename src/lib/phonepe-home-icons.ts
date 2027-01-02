export type PhonePeHomeIconCropShape = "circle" | "rounded-square";

export const PHONE_PE_HOME_ICON_OPTIONS = [
  { id: "transfer.mobile", label: "To Mobile Number", group: "Money Transfers", shape: "circle" },
  { id: "transfer.bank", label: "To Bank & Self A/c", group: "Money Transfers", shape: "circle" },
  { id: "transfer.wallet", label: "PhonePe Wallet", group: "Money Transfers", shape: "circle" },
  { id: "transfer.balance", label: "Check Balance", group: "Money Transfers", shape: "circle" },
  { id: "bill.mobile", label: "Mobile Recharge", group: "Recharge & Bills", shape: "rounded-square" },
  { id: "bill.rent", label: "Rent via Credit Card", group: "Recharge & Bills", shape: "rounded-square" },
  { id: "bill.electricity", label: "Electricity Bill", group: "Recharge & Bills", shape: "rounded-square" },
  { id: "bill.loan", label: "Loan Repayment", group: "Recharge & Bills", shape: "rounded-square" },
  { id: "sim", label: "SIM Card illustration", group: "Additional Home Services", shape: "rounded-square" },
  { id: "loan.personal", label: "Personal Loan", group: "Loans", shape: "circle" },
  { id: "loan.mutual", label: "Mutual Funds Loan", group: "Loans", shape: "circle" },
  { id: "loan.gold", label: "Gold Loan", group: "Loans", shape: "circle" },
  { id: "loan.score", label: "Credit Score", group: "Loans", shape: "circle" },
  { id: "metal.gold", label: "Gold", group: "Additional Home Services", shape: "circle" },
  { id: "metal.silver", label: "Silver", group: "Additional Home Services", shape: "circle" },
  { id: "metal.platinum", label: "Platinum", group: "Additional Home Services", shape: "circle" },
] as const satisfies readonly {
  id: string;
  label: string;
  group: string;
  shape: PhonePeHomeIconCropShape;
}[];

export type PhonePeHomeIconId = (typeof PHONE_PE_HOME_ICON_OPTIONS)[number]["id"];
export type PhonePeHomeIconGroup = (typeof PHONE_PE_HOME_ICON_OPTIONS)[number]["group"];

export const PHONE_PE_HOME_ICON_IDS: readonly PhonePeHomeIconId[] = PHONE_PE_HOME_ICON_OPTIONS.map((item) => item.id);
export const PHONE_PE_HOME_ICON_MAX_BYTES = 8 * 1024 * 1024;

const PHONE_PE_HOME_ICON_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const PHONE_PE_HOME_ICON_PATH = /^branding\/phonepe-home-icon-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i;

export const DEFAULT_PHONE_PE_HOME_ICON_PATHS = Object.fromEntries(
  PHONE_PE_HOME_ICON_IDS.map((id) => [id, ""]),
) as Record<PhonePeHomeIconId, string>;

export function isAllowedPhonePeHomeIcon(file: { type: string; size: number }): boolean {
  return PHONE_PE_HOME_ICON_TYPES.has(file.type)
    && Number.isFinite(file.size)
    && file.size > 0
    && file.size <= PHONE_PE_HOME_ICON_MAX_BYTES;
}

export function normalizePhonePeHomeIconPath(value: unknown): string {
  return typeof value === "string" && PHONE_PE_HOME_ICON_PATH.test(value) ? value : "";
}

export function normalizePhonePeHomeIconPaths(value: unknown): Record<PhonePeHomeIconId, string> {
  const source = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const paths = { ...DEFAULT_PHONE_PE_HOME_ICON_PATHS };
  for (const id of PHONE_PE_HOME_ICON_IDS) paths[id] = normalizePhonePeHomeIconPath(source[id]);
  return paths;
}