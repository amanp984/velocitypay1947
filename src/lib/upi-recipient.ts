export type ParsedUpiQrData = {
  upiId: string;
  recipientName?: string;
  amount?: number;
  currency?: string;
};

export type PaymentMethod = "upi" | "bank_transfer";

export function parseUpiQrData(raw: string): ParsedUpiQrData | null {
  const value = raw.trim();
  if (!value) return null;

  if (!value.toLowerCase().startsWith("upi://")) return { upiId: value };

  try {
    const url = new URL(value);
    const upiId = url.searchParams.get("pa")?.trim() ?? "";
    if (!upiId) return null;

    const rawAmount = url.searchParams.get("am")?.trim();
    const amountValue = rawAmount ? Number(rawAmount) : Number.NaN;
    const recipientName = url.searchParams.get("pn")?.trim() || undefined;
    const currency = url.searchParams.get("cu")?.trim() || undefined;

    return {
      upiId,
      ...(recipientName ? { recipientName } : {}),
      ...(Number.isFinite(amountValue) && amountValue > 0 ? { amount: amountValue } : {}),
      ...(currency ? { currency } : {}),
    };
  } catch {
    return null;
  }
}

export function resolveRecipientName(
  enteredName?: string | null,
  beneficiaryName?: string | null,
  qrName?: string | null,
): string {
  return enteredName?.trim() || beneficiaryName?.trim() || qrName?.trim() || "UPI Recipient";
}

export function maskUpiId(upiId?: string | null): string {
  const value = upiId?.trim() ?? "";
  if (!value) return "";

  const at = value.lastIndexOf("@");
  const name = at > 0 ? value.slice(0, at) : value;
  const provider = at > 0 ? value.slice(at + 1) : "";
  const mask = `${name.slice(0, 1)}•••`;
  return provider ? `${mask}@${provider}` : mask;
}

export function paymentMethodLabel(method?: string | null, upiId?: string | null): string {
  if (method === "upi") return "UPI";
  if (method === "bank_transfer") return "Bank account";
  return upiId?.trim() ? "UPI" : "Bank account";
}