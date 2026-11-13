export type AccountFieldKey =
  | "holderName"
  | "bankName"
  | "accountNumber"
  | "balance"
  | "ifsc"
  | "branchName"
  | "accountType"
  | "accountStatus"
  | "primaryStatus";

export type AccountVisibility = Record<AccountFieldKey, boolean>;

export const ACCOUNT_FIELDS: { key: AccountFieldKey; label: string }[] = [
  { key: "holderName", label: "Account holder" },
  { key: "bankName", label: "Bank name and logo" },
  { key: "accountNumber", label: "Masked account number" },
  { key: "balance", label: "Available balance" },
  { key: "ifsc", label: "IFSC code" },
  { key: "branchName", label: "Branch name" },
  { key: "accountType", label: "Account type" },
  { key: "accountStatus", label: "Account status" },
  { key: "primaryStatus", label: "Primary account status" },
];

export const DEFAULT_ACCOUNT_VISIBILITY: AccountVisibility = {
  holderName: true,
  bankName: true,
  accountNumber: true,
  balance: true,
  ifsc: true,
  branchName: true,
  accountType: true,
  accountStatus: true,
  primaryStatus: true,
};

export function normalizeAccountVisibility(input?: Partial<AccountVisibility> | null): AccountVisibility {
  return { ...DEFAULT_ACCOUNT_VISIBILITY, ...(input ?? {}) };
}

export function isAccountFieldVisible(visibility: AccountVisibility, field: AccountFieldKey) {
  return visibility[field];
}