import { getBank } from "@/lib/banks";
import { useBanks } from "@/lib/upi-store";

/** Resolve by the account's foreign key and subscribe to uploaded-logo changes. */
export function useBankRecord(bankId?: string | null) {
  const banks = useBanks();
  return banks.find((bank) => bank.id === bankId) ?? getBank(bankId);
}