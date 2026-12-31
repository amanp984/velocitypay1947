export type DemoFinalOutcome = "success" | "failed";
export type DemoInitialStatus = "pending" | "processing";
export type AdminDemoFinalizationWindow = {
  now: number;
  scheduledAt: number | null;
  finalizedAt: number | null;
  reviewRequired: boolean;
};

export type AdminDemoTransactionInput = {
  sender_bank_id: string;
  sender_bank_name: string;
  sender_account_masked: string;
  receiver_name: string;
  receiver_bank_id: string | null;
  receiver_bank: string;
  receiver_account: string | null;
  receiver_upi_id: string | null;
  payment_method: "upi" | "bank_transfer";
  amount: number;
  utr: string;
  status: DemoInitialStatus;
  type: "sent" | "received";
  note: null;
  created_at: string;
  demo_final_outcome: DemoFinalOutcome;
};

export function isDemoFinalOutcome(value: unknown): value is DemoFinalOutcome {
  return value === "success" || value === "failed";
}

export function chooseDemoInitialStatus(random: () => number = Math.random): DemoInitialStatus {
  return random() < 0.5 ? "pending" : "processing";
}

export function chooseDemoFinalOutcome(
  configuredOutcome: unknown,
  random: () => number = Math.random,
): DemoFinalOutcome {
  if (isDemoFinalOutcome(configuredOutcome)) return configuredOutcome;
  return random() < 7 / 9 ? "success" : "failed";
}

export function canAdminSetDemoFinalOutcome(window: AdminDemoFinalizationWindow): boolean {
  if (window.finalizedAt !== null || window.reviewRequired || window.scheduledAt === null) return true;
  return window.scheduledAt <= window.now;
}