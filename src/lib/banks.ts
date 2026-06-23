export type Bank = {
  id: string;
  name: string;
  short: string;
  color: string; // hex for the colored chip
};

export const BANKS: Bank[] = [
  { id: "hdfc", name: "HDFC Bank", short: "HDFC", color: "#004C8F" },
  { id: "icici", name: "ICICI Bank", short: "ICICI", color: "#B02A30" },
  { id: "sbi", name: "State Bank of India", short: "SBI", color: "#22409A" },
  { id: "axis", name: "Axis Bank", short: "AXIS", color: "#97144D" },
  { id: "kotak", name: "Kotak Mahindra Bank", short: "KOTAK", color: "#ED1C24" },
  { id: "federal", name: "Federal Bank", short: "FED", color: "#1E5BA8" },
  { id: "bob", name: "Bank of Baroda", short: "BOB", color: "#F26522" },
  { id: "idfc", name: "IDFC First Bank", short: "IDFC", color: "#9B1B30" },
  { id: "yes", name: "Yes Bank", short: "YES", color: "#00518F" },
  { id: "au", name: "AU Small Finance Bank", short: "AU", color: "#E40046" },
];

export function getBank(id?: string | null): Bank | undefined {
  if (!id) return undefined;
  return BANKS.find((b) => b.id === id);
}

export function getBankByName(name?: string | null): Bank | undefined {
  if (!name) return undefined;
  return BANKS.find((b) => b.name.toLowerCase() === name.toLowerCase());
}
