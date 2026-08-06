// Master bank database. `logoUrl` is empty for now; when populated (e.g. from
// a Supabase `bank-logos` bucket), the correct logo automatically renders
// everywhere via the BankLogo component.
export type BankCategory =
  | "Public Sector"
  | "Private Sector"
  | "Small Finance"
  | "Foreign"
  | "Cooperative"
  | "Payments & Other";

export type Bank = {
  id: string;
  name: string;
  short: string;
  color: string;
  category: BankCategory;
  logoUrl?: string;
  isActive?: boolean;
};

const mk = (
  name: string,
  short: string,
  color: string,
  category: BankCategory,
): Bank => ({
  id: name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, ""),
  name,
  short,
  color,
  category,
  logoUrl: "",
  isActive: true,
});

export const BANKS: Bank[] = [
  // Public Sector
  mk("State Bank of India", "SBI", "#22409A", "Public Sector"),
  mk("Bank of Baroda", "BOB", "#F26522", "Public Sector"),
  mk("Punjab National Bank", "PNB", "#A6192E", "Public Sector"),
  mk("Canara Bank", "CNB", "#00573F", "Public Sector"),
  mk("Union Bank of India", "UBI", "#E03A3E", "Public Sector"),
  mk("Indian Bank", "INDB", "#1B4F8B", "Public Sector"),
  mk("Bank of India", "BOI", "#F58220", "Public Sector"),
  mk("Central Bank of India", "CBI", "#9B1B30", "Public Sector"),
  mk("Indian Overseas Bank", "IOB", "#1F3A93", "Public Sector"),
  mk("UCO Bank", "UCO", "#1D5C9E", "Public Sector"),
  mk("Bank of Maharashtra", "BOM", "#FBB034", "Public Sector"),
  mk("Punjab & Sind Bank", "PSB", "#1E5BA8", "Public Sector"),

  // Private Sector
  mk("HDFC Bank", "HDFC", "#004C8F", "Private Sector"),
  mk("ICICI Bank", "ICICI", "#B02A30", "Private Sector"),
  mk("Axis Bank", "AXIS", "#97144D", "Private Sector"),
  mk("Kotak Mahindra Bank", "KOTAK", "#ED1C24", "Private Sector"),
  mk("IndusInd Bank", "INDS", "#7B2D8E", "Private Sector"),
  mk("Yes Bank", "YES", "#00518F", "Private Sector"),
  mk("IDFC FIRST Bank", "IDFC", "#9B1B30", "Private Sector"),
  mk("Federal Bank", "FED", "#1E5BA8", "Private Sector"),
  mk("RBL Bank", "RBL", "#0F2C5F", "Private Sector"),
  mk("South Indian Bank", "SIB", "#C1272D", "Private Sector"),
  mk("Karur Vysya Bank", "KVB", "#1B4F8B", "Private Sector"),
  mk("City Union Bank", "CUB", "#0F4C81", "Private Sector"),
  mk("Tamilnad Mercantile Bank", "TMB", "#1B4F8B", "Private Sector"),
  mk("Karnataka Bank", "KBL", "#A6192E", "Private Sector"),
  mk("DCB Bank", "DCB", "#0F4C81", "Private Sector"),
  mk("CSB Bank", "CSB", "#0B6E4F", "Private Sector"),
  mk("Nainital Bank", "NTB", "#1B4F8B", "Private Sector"),
  mk("Jammu & Kashmir Bank", "JKB", "#7A1F3D", "Private Sector"),

  // Small Finance
  mk("AU Small Finance Bank", "AU", "#E40046", "Small Finance"),
  mk("Ujjivan Small Finance Bank", "UJSF", "#7B2D8E", "Small Finance"),
  mk("Equitas Small Finance Bank", "EQSF", "#1D5C9E", "Small Finance"),
  mk("Jana Small Finance Bank", "JNSF", "#0F2C5F", "Small Finance"),
  mk("Suryoday Small Finance Bank", "SRSF", "#F58220", "Small Finance"),
  mk("Utkarsh Small Finance Bank", "UTSF", "#1E5BA8", "Small Finance"),
  mk("ESAF Small Finance Bank", "ESAF", "#0B6E4F", "Small Finance"),
  mk("Capital Small Finance Bank", "CPSF", "#1B4F8B", "Small Finance"),
  mk("Fincare Small Finance Bank", "FCSF", "#9B1B30", "Small Finance"),
  mk("North East Small Finance Bank", "NESF", "#00573F", "Small Finance"),
  mk("Shivalik Small Finance Bank", "SHSF", "#1F3A93", "Small Finance"),
  mk("Unity Small Finance Bank", "UNSF", "#A6192E", "Small Finance"),

  // Foreign
  mk("HSBC India", "HSBC", "#DB0011", "Foreign"),
  mk("Standard Chartered Bank", "SCB", "#0473EA", "Foreign"),
  mk("Citibank India", "CITI", "#1A4480", "Foreign"),
  mk("Deutsche Bank India", "DB", "#0018A8", "Foreign"),
  mk("DBS Bank India", "DBS", "#E60012", "Foreign"),
  mk("Bank of America", "BOA", "#012169", "Foreign"),
  mk("JPMorgan Chase Bank", "JPMC", "#1B4F8B", "Foreign"),
  mk("BNP Paribas", "BNPP", "#00915A", "Foreign"),
  mk("Barclays Bank", "BARC", "#00AEEF", "Foreign"),

  // Cooperative
  mk("Saraswat Bank", "SRSW", "#0F4C81", "Cooperative"),
  mk("Cosmos Bank", "CSMS", "#A6192E", "Cooperative"),
  mk("Bassein Catholic Cooperative Bank", "BCCB", "#1B4F8B", "Cooperative"),
  mk("Abhyudaya Cooperative Bank", "ABHY", "#0B6E4F", "Cooperative"),
  mk("Bharat Cooperative Bank", "BRTC", "#F58220", "Cooperative"),
  mk("NKGSB Cooperative Bank", "NKGSB", "#1E5BA8", "Cooperative"),
  mk("Thane Bharat Sahakari Bank", "TBSB", "#9B1B30", "Cooperative"),
  mk("Kalupur Commercial Cooperative Bank", "KCCB", "#1F3A93", "Cooperative"),
  mk("Mehsana Urban Cooperative Bank", "MUCB", "#00573F", "Cooperative"),
  mk("Rajkot Nagarik Sahakari Bank", "RNSB", "#7A1F3D", "Cooperative"),

  // Payments & Other
  mk("Bandhan Bank", "BDHN", "#E03A3E", "Payments & Other"),
  mk("IDBI Bank", "IDBI", "#0F4C81", "Payments & Other"),
  mk("Paytm Payments Bank", "PPB", "#00BAF2", "Payments & Other"),
  mk("India Post Payments Bank", "IPPB", "#A6192E", "Payments & Other"),
  mk("Airtel Payments Bank", "APB", "#ED1C24", "Payments & Other"),
  mk("NSDL Payments Bank", "NSDL", "#1B4F8B", "Payments & Other"),
  mk("Fino Payments Bank", "FINO", "#F58220", "Payments & Other"),
  mk("Dhanlaxmi Bank", "DLB", "#7A1F3D", "Payments & Other"),
  mk("Catholic Syrian Bank", "CSYB", "#0B6E4F", "Payments & Other"),
  mk("UPI", "UPI", "#1f6e57", "Payments & Other"),
].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));


export function getBank(id?: string | null): Bank | undefined {
  if (!id) return undefined;
  return BANKS.find((b) => b.id === id);
}

/**
 * Patches a runtime-known logoUrl (e.g. from the Supabase banks table)
 * onto the static catalog entry. Re-renders happen via the upi-store emit
 * that calls this for each row.
 */
export function applyBankLogo(id: string, logoUrl?: string | null) {
  const b = BANKS.find((x) => x.id === id);
  if (b && logoUrl) b.logoUrl = logoUrl;
}


export function getBankByName(name?: string | null): Bank | undefined {
  if (!name) return undefined;
  const n = name.toLowerCase().trim();
  return BANKS.find((b) => b.name.toLowerCase() === n);
}

export function searchBanks(query: string): Bank[] {
  const q = query.trim().toLowerCase();
  if (!q) return BANKS;
  return BANKS.filter(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.short.toLowerCase().includes(q) ||
      b.category.toLowerCase().includes(q),
  );
}
