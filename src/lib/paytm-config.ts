export const PAYTM_SCREEN_IDS = [
  "home",
  "profile",
  "pay-anyone",
  "scan-qr",
  "bank-transfer",
  "add-bank",
  "account-management",
  "payment-confirmation",
  "payment-amount",
  "payment-pin",
  "history",
  "details",
  "success",
  "failed",
  "pending",
  "receipt",
  "navigation",
] as const;

export const PAYTM_DESIGNER_SECTION_IDS = [
  "home", "profile", "branding", "pay-anyone", "scan-qr", "bank-transfer", "account-management",
  "payment-confirmation", "success", "failed", "pending", "history", "details",
  "receipt", "navigation", "appearance", "assets", "position-editor", "layer-manager",
] as const;

export type PaytmScreenId = (typeof PAYTM_SCREEN_IDS)[number];
export type PaytmDesignerSectionId = (typeof PAYTM_DESIGNER_SECTION_IDS)[number];
export type PaytmFailurePresetId = "failed1" | "failed2" | "failed3" | "failed4" | "failed5" | "failed6";
export type PaytmRoute = "/" | "/profile" | "/pay-anyone" | "/scan" | "/history" | "/balance" | "/statement" | "/manage-accounts" | "/alerts" | "/to-bank" | "/recharge" | "/explore" | "/insurance" | "/travel" | "/beneficiaries" | "/beneficiaries/add" | "/pay/amount" | "/pay/pin";
export type PaytmLayerKind = "text" | "card" | "icon" | "image" | "field" | "button" | "value" | "decoration";
export type PaytmLayerBinding = "appName" | "customerName" | "customerInitials" | "accountName" | "accountNumber" | "balance" | "recipient" | "amount" | "bank" | "account" | "senderBank" | "senderAccount" | "recipientLogo" | "senderLogo" | "remarks" | "reference" | "transactionId" | "dateTime" | "status" | "paymentMethod";

export type PaytmLayer = {
  id: string;
  label: string;
  kind: PaytmLayerKind;
  content: string;
  iconName: string;
  binding?: PaytmLayerBinding;
  to?: PaytmRoute;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  groupId: string;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  fontSize: number;
  fontKey: "system" | "roboto" | "manrope" | "jakarta" | "inter";
  fontWeight: 400 | 500 | 600 | 700 | 800;
  italic?: boolean;
  letterSpacing?: number;
  lineHeight?: number;
  maxWidth?: number;
  textWrap?: "wrap" | "nowrap";
  verticalAlign?: "top" | "center" | "bottom";
  shadow: "none" | "soft" | "medium" | "strong";
  color: string;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  padding: number;
  margin: number;
  align: "left" | "center" | "right";
  iconSize: number;
};

export type PaytmFailurePreset = {
  label: string;
  layout: "centered" | "compact" | "banner" | "card" | "steps" | "support";
  statusTitle: string;
  reason: string;
  retryLabel: string;
  supportText: string;
  iconName: string;
  accentColor: string;
  layers: PaytmLayer[];
};

export type PaytmConfig = {
  version: 1;
  branding: {
    displayName: string;
    tagline: string;
    logoPath: string;
    logoUrl: string;
    headerBackground: string;
  };
  colors: {
    accent: string;
    background: string;
    card: string;
    text: string;
    muted: string;
    success: string;
    error: string;
    warning: string;
  };
  typography: {
    fontKey: "system" | "roboto" | "manrope" | "jakarta" | "inter";
    baseSize: number;
    headingWeight: 400 | 500 | 600 | 700 | 800;
  };
  layout: {
    cardRadius: number;
    buttonRadius: number;
    screenPadding: number;
    navHeight: number;
  };
  navigation: Array<{ id: string; label: string; iconName: string; to: PaytmRoute }>;
  screens: Record<Exclude<PaytmScreenId, "failed">, PaytmLayer[]>;
  activeFailurePreset: PaytmFailurePresetId;
  failurePresets: Record<PaytmFailurePresetId, PaytmFailurePreset>;
};

const layer = (
  id: string,
  label: string,
  kind: PaytmLayerKind,
  content: string,
  x: number,
  y: number,
  width: number,
  height: number,
  options: Partial<PaytmLayer> = {},
): PaytmLayer => ({
  id,
  label,
  kind,
  content,
  iconName: "CircleHelp",
  x,
  y,
  width,
  height,
  rotation: 0,
  groupId: "",
  zIndex: 1,
  visible: true,
  locked: false,
  fontSize: 14,
  fontKey: "jakarta",
  fontWeight: 500,
  shadow: "none",
  color: "#17212b",
  backgroundColor: "transparent",
  borderColor: "transparent",
  borderWidth: 1,
  borderRadius: 12,
  padding: 4,
  margin: 0,
  align: "left",
  iconSize: 22,
  ...options,
});

const DEFAULT_NAVIGATION: PaytmConfig["navigation"] = [
  { id: "home", label: "Home", iconName: "House", to: "/" },
  { id: "pay", label: "Pay", iconName: "Send", to: "/pay-anyone" },
  { id: "scan", label: "Scan", iconName: "QrCode", to: "/scan" },
  { id: "history", label: "History", iconName: "Clock3", to: "/history" },
  { id: "accounts", label: "Accounts", iconName: "Wallet", to: "/manage-accounts" },
];

const DEFAULT_SCREENS: PaytmConfig["screens"] = {
  home: [
    layer("home.logo", "App logo", "image", "", 5, 3, 12, 7, { iconName: "CircleHelp" }),
    layer("home.appName", "App name", "text", "", 18, 3, 48, 6, { binding: "appName", fontSize: 17, fontWeight: 700 }),
    layer("home.avatar", "Customer avatar initials", "card", "A", 70, 2, 10, 7, { binding: "customerInitials", backgroundColor: "#e7f2ef", borderRadius: 40, align: "center", fontWeight: 700 }),
    layer("home.profile", "Customer name and profile", "button", "Customer", 81, 2, 15, 7, { binding: "customerName", iconName: "UserRound", to: "/profile", fontSize: 11 }),
    layer("home.search", "Search people to pay", "field", "Search contacts to pay", 5, 9, 90, 5, { iconName: "Search", zIndex: 5 }),
    layer("home.categories", "Service categories", "text", "UPI|Recharge|Travel|Insurance|Offers", 5, 13, 90, 5, { padding: 2, borderRadius: 24 }),
    layer("home.shortcutsTitle", "Payment shortcuts title", "text", "Pay & transfer", 5, 18, 68, 3, { fontSize: 16, fontWeight: 700 }),
    layer("home.notification", "Notifications shortcut", "button", "Alerts", 80, 18, 16, 5, { iconName: "Bell", to: "/alerts", fontSize: 10 }),
    layer("home.scan", "Scan QR shortcut", "button", "Scan QR", 3, 22, 22, 9, { iconName: "QrCode", to: "/scan", align: "center" }),
    layer("home.payAnyone", "Pay anyone shortcut", "button", "Pay anyone", 27, 22, 22, 9, { iconName: "Send", to: "/pay-anyone", align: "center" }),
    layer("home.bankTransfer", "Bank transfer shortcut", "button", "To Bank", 51, 22, 22, 9, { iconName: "Landmark", to: "/to-bank", align: "center" }),
    layer("home.balanceHistory", "Balance and history shortcut", "button", "Balance & History", 75, 22, 22, 9, { iconName: "Clock3", to: "/balance", align: "center", fontSize: 10 }),
    layer("home.receive", "Receive money shortcut", "button", "Receive Money", 3, 32, 22, 8, { iconName: "Wallet", to: "/profile", align: "center", fontSize: 10 }),
    layer("home.upiServices", "UPI services shortcut", "button", "UPI Services", 27, 32, 22, 8, { iconName: "QrCode", to: "/explore", align: "center", fontSize: 10 }),
    layer("home.splitBills", "Split bills shortcut", "button", "Split Bills", 51, 32, 22, 8, { iconName: "Users", to: "/pay-anyone", align: "center", fontSize: 10 }),
    layer("home.rewards", "Rewards and offers shortcut", "button", "Rewards", 75, 32, 22, 8, { iconName: "ShieldCheck", to: "/explore", align: "center", fontSize: 10 }),
    layer("home.balanceCard", "Balance summary", "card", "", 5, 41, 90, 7, { backgroundColor: "#ffffff", padding: 8, borderRadius: 16 }),
    layer("home.balanceLabel", "Balance caption", "text", "Available demo balance", 9, 42, 82, 2, { fontSize: 10 }),
    layer("home.balance", "Balance value", "value", "₹0.00", 9, 45, 82, 3, { binding: "balance", fontSize: 18, fontWeight: 700, to: "/balance" }),
    layer("home.billsTitle", "Recharge and bills title", "text", "Recharge & Bills", 5, 50, 68, 3, { fontSize: 15, fontWeight: 700 }),
    layer("home.billsViewAll", "Recharge view all", "button", "View All", 76, 49, 20, 4, { iconName: "ArrowRight", to: "/recharge", fontSize: 10, align: "right" }),
    layer("home.mobile", "Mobile recharge shortcut", "button", "Mobile Recharge", 3, 54, 22, 8, { iconName: "Smartphone", to: "/recharge", align: "center", fontSize: 10 }),
    layer("home.creditBill", "Credit card bill shortcut", "button", "Credit Card Bill", 27, 54, 22, 8, { iconName: "CreditCard", to: "/recharge", align: "center", fontSize: 10 }),
    layer("home.electricity", "Electricity bill shortcut", "button", "Electricity", 51, 54, 22, 8, { iconName: "Zap", to: "/recharge", align: "center", fontSize: 10 }),
    layer("home.loanEmi", "Loan EMI shortcut", "button", "Loan EMI", 75, 54, 22, 8, { iconName: "ReceiptText", to: "/recharge", align: "center", fontSize: 10 }),
    layer("home.postpaid", "Postpaid-inspired service card", "card", "Postpaid-style credit tools|Demo only · no credit service is connected", 5, 64, 90, 8, { backgroundColor: "#e7f2ef", padding: 10, borderRadius: 18, to: "/explore" }),
    layer("home.goldTitle", "Gold and silver section title", "text", "Gold & Silver", 5, 73, 90, 3, { fontSize: 15, fontWeight: 700 }),
    layer("home.gold", "Gold savings shortcut", "button", "Gold", 20, 77, 28, 8, { iconName: "Wallet", to: "/explore", align: "center" }),
    layer("home.silver", "Silver savings shortcut", "button", "Silver", 52, 77, 28, 8, { iconName: "Wallet", to: "/explore", align: "center" }),
    layer("home.servicesTitle", "Financial services title", "text", "Financial Services", 5, 86, 90, 3, { fontSize: 15, fontWeight: 700 }),
    layer("home.insurance", "Insurance shortcut", "button", "Insurance", 8, 90, 25, 7, { iconName: "ShieldCheck", to: "/insurance", align: "center", fontSize: 10 }),
    layer("home.personalLoan", "Personal loan shortcut", "button", "Personal Loan", 37, 90, 25, 7, { iconName: "CreditCard", to: "/explore", align: "center", fontSize: 10 }),
    layer("home.mutualFunds", "Mutual funds shortcut", "button", "Mutual Funds", 66, 90, 25, 7, { iconName: "Wallet", to: "/explore", align: "center", fontSize: 10 }),
    layer("home.toolsTitle", "Free tools section title", "text", "Free Tools", 5, 98, 90, 3, { fontSize: 15, fontWeight: 700 }),
    layer("home.tools", "Free tools shortcut", "button", "Explore Free Tools", 5, 102, 90, 6, { iconName: "Search", to: "/explore", align: "center", fontSize: 11 }),
    layer("home.promoTitle", "Offers carousel title", "text", "Offers & more", 5, 109, 90, 3, { fontSize: 15, fontWeight: 700 }),
    layer("home.promo", "Promotional banners carousel", "card", "Discover new services|Demo offers only · not redeemable|Explore payment tools", 5, 113, 90, 8, { backgroundColor: "#eef4f0", padding: 8, borderRadius: 18 }),
    layer("home.notice", "Simulation notice", "text", "Demo interface · simulated payments only", 5, 123, 90, 4, { fontSize: 8, align: "center" }),
  ],
  profile: [
    layer("profile.header", "Profile screen title", "text", "My QR & Profile", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("profile.name", "Profile name", "value", "Account holder", 5, 17, 90, 6, { binding: "customerName", fontSize: 18, fontWeight: 700 }),
    layer("profile.account", "Primary account", "value", "Linked bank account", 5, 24, 90, 5, { binding: "accountName", fontSize: 12 }),
    layer("profile.qrIcon", "Receive QR icon", "icon", "", 34, 34, 32, 24, { iconName: "QrCode", iconSize: 72, align: "center", color: "#137a68" }),
    layer("profile.qrTitle", "Receive QR heading", "text", "Receive by UPI QR", 5, 62, 90, 5, { fontSize: 17, fontWeight: 700, align: "center" }),
    layer("profile.qrStatus", "QR availability message", "text", "No UPI receive address is connected in this demo.", 8, 69, 84, 7, { fontSize: 12, align: "center" }),
    layer("profile.linkedTitle", "Linked accounts heading", "text", "Linked bank accounts", 5, 80, 90, 5, { fontSize: 16, fontWeight: 700 }),
    layer("profile.share", "Share profile action", "button", "Share profile", 5, 88, 43, 8, { iconName: "Share2", align: "center" }),
    layer("profile.manage", "Account settings action", "button", "Account settings", 52, 88, 43, 8, { iconName: "Wallet", to: "/manage-accounts", align: "center" }),
    layer("profile.alerts", "Notification settings action", "button", "Notifications", 5, 98, 43, 8, { iconName: "Bell", to: "/alerts", align: "center" }),
    layer("profile.statement", "Statement action", "button", "Statements", 52, 98, 43, 8, { iconName: "ReceiptText", to: "/statement", align: "center" }),
    layer("profile.notice", "Profile test disclosure", "text", "Profile QR is not a bank-confirmed payment destination.", 5, 110, 90, 6, { fontSize: 9, align: "center" }),
  ],
  "pay-anyone": [
    layer("pay.header", "Page title", "text", "Pay anyone", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("pay.recipient", "Recipient field", "field", "UPI ID or mobile number", 5, 16, 90, 9),
    layer("pay.saved", "Saved recipient list", "card", "Saved recipients", 5, 29, 90, 13, { backgroundColor: "#ffffff", padding: 12 }),
    layer("pay.add", "Add recipient action", "button", "Add beneficiary", 5, 46, 43, 9, { iconName: "UserRoundPlus", to: "/beneficiaries/add", align: "center" }),
    layer("pay.continue", "Continue action", "button", "Continue · simulation", 52, 46, 43, 9, { iconName: "ArrowRight", to: "/pay/amount", align: "center" }),
    layer("pay.notice", "Simulation notice", "text", "Demo flow · no bank transfer", 5, 63, 90, 7, { fontSize: 11, align: "center" }),
  ],
  "scan-qr": [
    layer("scan.header", "Page title", "text", "Scan QR", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("scan.frame", "QR scan area", "card", "QR preview area", 13, 16, 74, 34, { iconName: "ScanLine", backgroundColor: "#e8f1fb", align: "center", padding: 18 }),
    layer("scan.upi", "UPI ID field", "field", "UPI ID or QR Data", 5, 55, 90, 8),
    layer("scan.recipient", "Recipient name field", "field", "Recipient Name", 5, 66, 90, 8),
    layer("scan.continue", "Continue action", "button", "Continue · simulation", 5, 78, 90, 8, { iconName: "ArrowRight", align: "center" }),
    layer("scan.notice", "Simulation notice", "text", "Test flow · not bank confirmed", 5, 91, 90, 5, { fontSize: 10, align: "center" }),
  ],
  "bank-transfer": [
    layer("bank.header", "Page title", "text", "Bank transfer", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("bank.source", "Sending account", "card", "Primary account · masked", 5, 16, 90, 11, { backgroundColor: "#ffffff", padding: 12 }),
    layer("bank.selector", "Recipient bank selector", "field", "Choose beneficiary bank", 5, 31, 90, 9),
    layer("bank.account", "Account field", "field", "Account number", 5, 43, 90, 9),
    layer("bank.ifsc", "IFSC field", "field", "IFSC code", 5, 55, 90, 9),
    layer("bank.continue", "Continue action", "button", "Continue · simulation", 5, 71, 90, 9, { iconName: "ArrowRight", align: "center" }),
    layer("bank.notice", "Simulation notice", "text", "Test flow · no bank transfer", 5, 87, 90, 6, { fontSize: 10, align: "center" }),
  ],
  "add-bank": [
    layer("add.header", "Page title", "text", "Add bank account", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("add.holder", "Account holder field", "field", "Account holder name", 5, 17, 90, 8),
    layer("add.bank", "Bank selector", "field", "Select bank", 5, 28, 90, 8),
    layer("add.number", "Account number field", "field", "Account number", 5, 39, 90, 8),
    layer("add.ifsc", "IFSC field", "field", "IFSC code", 5, 50, 90, 8),
    layer("add.type", "Account type selector", "field", "Savings / Current", 5, 61, 90, 8),
    layer("add.submit", "Save action", "button", "Request account setup", 5, 75, 90, 9, { iconName: "ShieldCheck", align: "center" }),
    layer("add.notice", "Admin-managed data note", "text", "Customer account records are managed by Admin.", 5, 89, 90, 6, { fontSize: 10, align: "center" }),
  ],
  "account-management": [
    layer("accounts.header", "Accounts title", "text", "Balance & accounts", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("accounts.balanceCard", "Selected account card", "card", "", 5, 17, 90, 20, { backgroundColor: "#ffffff", padding: 12 }),
    layer("accounts.accountName", "Account name", "value", "Primary account", 9, 20, 82, 5, { binding: "accountName", fontWeight: 700 }),
    layer("accounts.accountNumber", "Masked account number", "value", "•••• 0000", 9, 26, 82, 5, { binding: "accountNumber", fontSize: 12 }),
    layer("accounts.balance", "Available balance", "value", "₹0.00", 9, 31, 82, 5, { binding: "balance", fontSize: 20, fontWeight: 700 }),
    layer("accounts.manage", "Manage accounts action", "button", "Manage accounts", 5, 43, 90, 8, { iconName: "Wallet", to: "/manage-accounts", align: "center" }),
    layer("accounts.statement", "Statement action", "button", "Statement", 5, 54, 90, 8, { iconName: "ReceiptText", to: "/statement", align: "center" }),
    layer("accounts.transfer", "Bank transfer action", "button", "To bank or self account", 5, 65, 90, 8, { iconName: "Landmark", to: "/to-bank", align: "center" }),
    layer("accounts.add", "Add bank account action", "button", "Add a beneficiary bank", 5, 76, 90, 8, { iconName: "ArrowRight", to: "/beneficiaries/add", align: "center" }),
    layer("accounts.notice", "Account data notice", "text", "Account data comes from saved app records.", 5, 89, 90, 5, { fontSize: 10, align: "center" }),
  ],
  "payment-confirmation": [
    layer("confirm.header", "Page title", "text", "Confirm payment", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("confirm.recipient", "Recipient", "value", "Preview recipient", 5, 18, 90, 7, { binding: "recipient", fontSize: 18, fontWeight: 700 }),
    layer("confirm.amount", "Amount", "value", "₹0.00", 5, 28, 90, 9, { binding: "amount", fontSize: 28, fontWeight: 700 }),
    layer("confirm.bank", "Bank information", "value", "Recipient bank", 5, 42, 90, 7, { binding: "bank" }),
    layer("confirm.account", "Masked account", "value", "•••• 1234", 5, 52, 90, 7, { binding: "account" }),
    layer("confirm.cancel", "Cancel action", "button", "Back", 5, 68, 42, 9, { iconName: "ArrowLeft", align: "center" }),
    layer("confirm.pay", "Confirm action", "button", "Confirm test payment", 52, 68, 43, 9, { iconName: "LockKeyhole", align: "center" }),
    layer("confirm.notice", "Simulation notice", "text", "Test payment · not bank confirmed", 5, 85, 90, 6, { fontSize: 10, align: "center" }),
  ],
  "payment-amount": [
    layer("amount.header", "Payment amount title", "text", "Enter amount", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("amount.recipient", "Recipient name", "value", "Preview recipient", 5, 18, 90, 6, { binding: "recipient", fontSize: 17, fontWeight: 700 }),
    layer("amount.bank", "Recipient bank or UPI", "value", "Recipient account", 5, 25, 90, 5, { binding: "bank", fontSize: 11 }),
    layer("amount.value", "Payment amount", "value", "₹0.00", 5, 36, 90, 10, { binding: "amount", fontSize: 30, fontWeight: 700, align: "center" }),
    layer("amount.sender", "Sender account", "value", "Sender account · masked", 5, 52, 90, 7, { binding: "senderAccount" }),
    layer("amount.continue", "Continue to review", "button", "Continue to test PIN", 5, 69, 90, 9, { iconName: "ArrowRight", align: "center", to: "/pay/pin" }),
    layer("amount.notice", "Simulation notice", "text", "TEST PAYMENT · NO BANK TRANSFER", 5, 88, 90, 6, { fontSize: 9, align: "center" }),
  ],
  "payment-pin": [
    layer("pin.header", "Payment confirmation title", "text", "Confirm test payment", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("pin.recipient", "Recipient", "value", "Preview recipient", 5, 18, 90, 6, { binding: "recipient", fontWeight: 700 }),
    layer("pin.amount", "Amount", "value", "₹0.00", 5, 27, 90, 8, { binding: "amount", fontSize: 26, fontWeight: 700 }),
    layer("pin.sender", "Sender account", "value", "Sender account · masked", 5, 39, 90, 6, { binding: "senderAccount" }),
    layer("pin.entry", "Demo PIN entry", "field", "Four-digit demo PIN", 5, 53, 90, 8, { iconName: "LockKeyhole" }),
    layer("pin.submit", "Confirm test payment", "button", "Save test transaction", 5, 68, 90, 9, { iconName: "ShieldCheck", align: "center" }),
    layer("pin.notice", "Simulation notice", "text", "NO REAL UPI PIN OR BANK TRANSFER", 5, 88, 90, 6, { fontSize: 9, align: "center" }),
  ],
  history: [
    layer("history.header", "Page title", "text", "Transaction history", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("history.notice", "Simulation notice", "text", "SIMULATED TRANSACTIONS · NOT BANK CONFIRMED", 5, 15, 90, 5, { fontSize: 9, align: "center" }),
    layer("history.balance", "Balance and account summary", "card", "Available demo balance", 5, 22, 90, 10, { backgroundColor: "#ffffff", padding: 10 }),
    layer("history.monthly", "Monthly totals heading", "text", "Monthly totals · saved test records", 5, 34, 90, 5, { fontSize: 13, fontWeight: 700 }),
    layer("history.categories", "Transaction category filters", "text", "Filter by", 5, 42, 90, 5, { fontSize: 11 }),
    layer("history.search", "Search field", "field", "Search transactions", 5, 50, 90, 8),
    layer("history.row.name", "Recipient name", "value", "Preview recipient", 7, 37, 52, 6, { binding: "recipient", fontWeight: 600 }),
    layer("history.row.amount", "Amount", "value", "₹0.00", 63, 37, 30, 6, { binding: "amount", align: "right", fontWeight: 700 }),
    layer("history.row.status", "Status label", "value", "Test status", 7, 45, 40, 5, { binding: "status", fontSize: 11 }),
    layer("history.row.date", "Date and time", "value", "Date · time", 50, 45, 43, 5, { binding: "dateTime", fontSize: 10, align: "right" }),
    layer("history.more", "View all action", "button", "Transaction details", 5, 56, 90, 8, { iconName: "ReceiptText", align: "center" }),
  ],
  details: [
    layer("details.header", "Page title", "text", "Transaction details", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("details.paidToLabel", "Paid to label", "text", "Paid to", 5, 14, 90, 3, { fontSize: 10, fontWeight: 700 }),
    layer("details.recipientLogo", "Recipient bank logo", "image", "", 5, 19, 14, 9, { binding: "recipientLogo", iconName: "Building2" }),
    layer("details.recipient", "Recipient name", "value", "Preview recipient", 22, 19, 73, 5, { binding: "recipient", fontSize: 17, fontWeight: 700 }),
    layer("details.bank", "Recipient bank name", "value", "Recipient bank", 22, 25, 73, 4, { binding: "bank", fontSize: 11 }),
    layer("details.account", "Masked account number", "value", "•••• 1234", 22, 30, 73, 4, { binding: "account", fontSize: 11 }),
    layer("details.amountLabel", "Amount label", "text", "Amount", 5, 37, 90, 3, { fontSize: 10, fontWeight: 700 }),
    layer("details.amount", "Amount", "value", "₹0.00", 5, 41, 90, 8, { binding: "amount", fontSize: 28, fontWeight: 700 }),
    layer("details.status", "Status label", "value", "Test status", 5, 51, 90, 4, { binding: "status", align: "center" }),
    layer("details.transferTitle", "Transfer details heading", "text", "Transfer details", 5, 58, 90, 4, { fontSize: 13, fontWeight: 700 }),
    layer("details.senderLogo", "Sender bank logo", "image", "", 5, 64, 12, 6, { binding: "senderLogo", iconName: "Building2" }),
    layer("details.senderBank", "Sender bank name", "value", "Sender bank · saved record", 20, 64, 75, 4, { binding: "senderBank", fontSize: 10 }),
    layer("details.senderAccount", "Masked sender account", "value", "Masked sender account", 20, 69, 75, 4, { binding: "senderAccount", fontSize: 10 }),
    layer("details.dateTime", "Date and time", "value", "Date · time", 5, 75, 90, 4, { binding: "dateTime", fontSize: 10 }),
    layer("details.paymentMethod", "Payment method", "value", "Payment method · test", 5, 80, 90, 4, { binding: "paymentMethod", fontSize: 10 }),
    layer("details.reference", "Reference number", "value", "Reference · test", 5, 85, 90, 4, { binding: "reference", fontSize: 10 }),
    layer("details.transactionId", "Transaction ID", "value", "Transaction ID · test", 5, 90, 90, 4, { binding: "transactionId", fontSize: 10 }),
    layer("details.notice", "Simulation notice", "text", "TEST TRANSACTION · NOT BANK CONFIRMED", 5, 97, 90, 3, { fontSize: 8, align: "center" }),
  ],
  success: [
    layer("success.icon", "Success icon", "icon", "", 38, 6, 24, 10, { iconName: "CircleCheck", iconSize: 50, align: "center", color: "#117d59" }),
    layer("success.title", "Success status", "text", "Payment successful · test", 5, 20, 90, 7, { fontSize: 20, fontWeight: 700, align: "center" }),
    layer("success.savedStatus", "Saved transaction status", "value", "Successful · test", 5, 28, 90, 4, { binding: "status", fontSize: 10, align: "center" }),
    layer("success.amount", "Amount", "value", "₹0.00", 5, 34, 90, 9, { binding: "amount", fontSize: 30, fontWeight: 700, align: "center" }),
    layer("success.paidToLabel", "Paid to label", "text", "Paid to", 5, 46, 90, 3, { fontSize: 10, fontWeight: 700, align: "center" }),
    layer("success.recipientLogo", "Recipient bank logo", "image", "", 16, 51, 12, 7, { binding: "recipientLogo", iconName: "Building2" }),
    layer("success.recipient", "Recipient", "value", "Preview recipient", 30, 51, 60, 6, { binding: "recipient", align: "center" }),
    layer("success.bank", "Recipient bank name", "value", "Recipient bank", 5, 59, 90, 4, { binding: "bank", align: "center", fontSize: 10 }),
    layer("success.dateTime", "Date and time", "value", "Date · time", 5, 64, 90, 5, { binding: "dateTime", align: "center" }),
    layer("success.view", "View details action", "button", "View transaction details", 5, 70, 90, 9, { iconName: "ReceiptText", align: "center" }),
    layer("success.notice", "Simulation notice", "text", "SIMULATED · NOT BANK CONFIRMED", 5, 87, 90, 6, { fontSize: 10, align: "center" }),
  ],
  pending: [
    layer("pending.icon", "Pending icon", "icon", "", 38, 7, 24, 10, { iconName: "Clock3", iconSize: 48, align: "center", color: "#a36a00" }),
    layer("pending.title", "Pending status", "text", "Payment pending · test", 5, 21, 90, 7, { fontSize: 20, fontWeight: 700, align: "center" }),
    layer("pending.savedStatus", "Saved transaction status", "value", "Pending · test", 5, 29, 90, 4, { binding: "status", fontSize: 10, align: "center" }),
    layer("pending.amount", "Amount", "value", "₹0.00", 5, 36, 90, 9, { binding: "amount", fontSize: 28, fontWeight: 700, align: "center" }),
    layer("pending.recipient", "Recipient", "value", "Preview recipient", 5, 48, 90, 6, { binding: "recipient", align: "center" }),
    layer("pending.explanation", "Pending explanation", "text", "This saved test status is not a bank confirmation.", 8, 59, 84, 9, { fontSize: 12, align: "center" }),
    layer("pending.history", "View history action", "button", "Check history", 5, 73, 90, 9, { iconName: "Clock3", align: "center" }),
    layer("pending.notice", "Simulation notice", "text", "TEST TRANSACTION · NOT BANK CONFIRMED", 5, 89, 90, 5, { fontSize: 9, align: "center" }),
  ],
  receipt: [
    layer("receipt.brand", "Receipt branding", "text", "", 5, 4, 90, 6, { binding: "appName", fontSize: 16, fontWeight: 700, align: "center" }),
    layer("receipt.status", "Status label", "value", "Test status", 5, 13, 90, 6, { binding: "status", align: "center" }),
    layer("receipt.amount", "Amount", "value", "₹0.00", 5, 23, 90, 9, { binding: "amount", fontSize: 28, fontWeight: 700, align: "center" }),
    layer("receipt.paidToLabel", "Paid to label", "text", "Paid to", 5, 33, 90, 3, { fontSize: 9, fontWeight: 700, align: "center" }),
    layer("receipt.recipientLogo", "Recipient bank logo", "image", "", 10, 39, 12, 7, { binding: "recipientLogo", iconName: "Building2" }),
    layer("receipt.recipient", "Recipient", "value", "Preview recipient", 24, 39, 66, 6, { binding: "recipient", align: "center" }),
    layer("receipt.bank", "Recipient bank name", "value", "Recipient bank", 5, 47, 90, 4, { binding: "bank" }),
    layer("receipt.account", "Masked account", "value", "•••• 1234", 5, 52, 90, 4, { binding: "account" }),
    layer("receipt.senderLogo", "Sender bank logo", "image", "", 5, 58, 12, 5, { binding: "senderLogo", iconName: "Building2" }),
    layer("receipt.senderBank", "Sender bank", "value", "Sender bank · saved record", 20, 58, 75, 4, { binding: "senderBank", fontSize: 10 }),
    layer("receipt.senderAccount", "Masked sender account", "value", "Masked sender account", 20, 63, 75, 4, { binding: "senderAccount", fontSize: 10 }),
    layer("receipt.dateTime", "Date and time", "value", "Date · time", 5, 68, 90, 4, { binding: "dateTime", fontSize: 10 }),
    layer("receipt.paymentMethod", "Payment method", "value", "Test payment method", 5, 73, 90, 4, { binding: "paymentMethod", fontSize: 10 }),
    layer("receipt.reference", "Reference number", "value", "Test reference", 5, 78, 90, 4, { binding: "reference", fontSize: 10 }),
    layer("receipt.transactionId", "Transaction ID", "value", "Test transaction ID", 5, 83, 90, 4, { binding: "transactionId", fontSize: 10 }),
    layer("receipt.remarks", "Remarks", "value", "Saved remark", 5, 87, 90, 4, { binding: "remarks", fontSize: 9 }),
    layer("receipt.disclosure", "Simulation disclosure", "text", "TEST RECEIPT · NOT BANK CONFIRMED", 5, 93, 90, 4, { fontSize: 8, align: "center" }),
  ],
  navigation: DEFAULT_NAVIGATION.map((item, index) => layer(`nav.${item.id}`, `${item.label} navigation item`, "button", item.label, 3 + index * 19, 70, 18, 18, { iconName: item.iconName, to: item.to, align: "center", fontSize: 10 })),
};

const FAILURE_DEFINITIONS: Array<Omit<PaytmFailurePreset, "layers"> & { id: PaytmFailurePresetId }> = [
  { id: "failed1", label: "Payment Failed", layout: "centered", statusTitle: "Payment failed", reason: "The test payment could not be completed.", retryLabel: "Try again", supportText: "Review the recipient details before starting another test.", iconName: "CircleX", accentColor: "#b42318" },
  { id: "failed2", label: "Transfer Unsuccessful", layout: "compact", statusTitle: "Transfer unsuccessful", reason: "The demo recipient bank did not respond.", retryLabel: "Start again", supportText: "Check the demo transaction in History.", iconName: "CircleAlert", accentColor: "#9a3412" },
  { id: "failed3", label: "Payment Not Completed", layout: "banner", statusTitle: "Payment not completed", reason: "The demo flow was interrupted before completion.", retryLabel: "Review payment", supportText: "No bank transfer was made by this demo.", iconName: "TriangleAlert", accentColor: "#a16207" },
  { id: "failed4", label: "Transaction Declined", layout: "card", statusTitle: "Transaction declined", reason: "This sample outcome was marked declined.", retryLabel: "Try another payment", supportText: "The saved test status remains unchanged.", iconName: "Ban", accentColor: "#7f1d1d" },
  { id: "failed5", label: "Processing Failed", layout: "steps", statusTitle: "Processing failed", reason: "The test transaction did not pass the demo processing step.", retryLabel: "Return to Pay", supportText: "Use the existing demo payment flow to try again.", iconName: "OctagonX", accentColor: "#b91c1c" },
  { id: "failed6", label: "Could Not Complete", layout: "support", statusTitle: "Could not complete payment", reason: "The demo could not confirm the requested test outcome.", retryLabel: "Back to payments", supportText: "Contact the app administrator for demo assistance.", iconName: "CircleHelp", accentColor: "#6b2737" },
];

const BASE_FAILURE_LAYERS = [
  layer("failure.icon", "Failure icon", "icon", "", 38, 7, 24, 10, { iconName: "CircleX", iconSize: 48, align: "center", color: "#b42318" }),
  layer("failure.title", "Failure status", "text", "Payment failed", 5, 21, 90, 7, { fontSize: 20, fontWeight: 700, align: "center" }),
  layer("failure.savedStatus", "Saved transaction status", "value", "Failed · test", 5, 29, 90, 4, { binding: "status", fontSize: 10, align: "center" }),
  layer("failure.amount", "Amount", "value", "₹0.00", 5, 35, 90, 8, { binding: "amount", fontSize: 26, fontWeight: 700, align: "center" }),
  layer("failure.reason", "Failure reason", "text", "The test payment could not be completed.", 8, 45, 84, 9, { fontSize: 13, align: "center" }),
  layer("failure.retry", "Retry direction", "button", "Try again", 5, 62, 90, 9, { iconName: "RefreshCw", align: "center" }),
  layer("failure.support", "Support direction", "text", "Review the test transaction in History.", 8, 76, 84, 7, { fontSize: 11, align: "center" }),
  layer("failure.disclosure", "Simulation disclosure", "text", "FAILED TEST TRANSACTION · NOT BANK CONFIRMED", 5, 89, 90, 5, { fontSize: 9, align: "center" }),
];

const FAILURE_LAYOUT_POSITIONS: Record<PaytmFailurePreset["layout"], Partial<Record<string, Partial<PaytmLayer>>>> = {
  centered: {},
  compact: {
    "failure.icon": { x: 5, y: 11, width: 14, height: 8 },
    "failure.title": { x: 22, y: 11, width: 72, height: 8, align: "left" },
    "failure.savedStatus": { x: 22, y: 20, width: 72, height: 4, align: "left" },
    "failure.amount": { y: 26, height: 7 },
    "failure.reason": { x: 5, y: 37, width: 90, height: 8, align: "left" },
    "failure.retry": { y: 54, height: 8 },
    "failure.support": { x: 5, y: 68, width: 90, height: 7, align: "left" },
    "failure.disclosure": { y: 86, height: 5 },
  },
  banner: {
    "failure.icon": { x: 5, y: 8, width: 14, height: 10 },
    "failure.title": { x: 22, y: 8, width: 72, height: 10, align: "left", backgroundColor: "#b42318", color: "#ffffff" },
    "failure.savedStatus": { x: 22, y: 19, width: 72, height: 4, align: "left" },
    "failure.amount": { x: 5, y: 25, width: 90, height: 8, align: "left" },
    "failure.reason": { x: 5, y: 37, width: 90, height: 9, align: "left" },
    "failure.retry": { y: 57, height: 9 },
    "failure.support": { y: 72, height: 7, align: "left" },
  },
  card: {
    "failure.title": { x: 5, y: 17, width: 90, height: 8 },
    "failure.savedStatus": { y: 26, height: 4 },
    "failure.amount": { y: 32, height: 9 },
    "failure.reason": { x: 8, y: 45, width: 84, height: 15, backgroundColor: "#ffffff", borderRadius: 16, padding: 14 },
    "failure.retry": { y: 63, height: 9 },
    "failure.support": { y: 77, height: 7 },
  },
  steps: {
    "failure.icon": { x: 5, y: 7, width: 14, height: 8 },
    "failure.title": { x: 22, y: 7, width: 72, height: 8, align: "left" },
    "failure.savedStatus": { x: 22, y: 16, width: 72, height: 4, align: "left" },
    "failure.amount": { y: 22, height: 8 },
    "failure.reason": { x: 8, y: 34, width: 84, height: 9 },
    "failure.retry": { y: 51, height: 8 },
    "failure.support": { y: 65, height: 7 },
    "failure.disclosure": { y: 82, height: 6 },
  },
  support: {
    "failure.icon": { x: 38, y: 5, width: 24, height: 9 },
    "failure.title": { x: 5, y: 17, width: 90, height: 7 },
    "failure.savedStatus": { x: 5, y: 25, width: 90, height: 4 },
    "failure.amount": { y: 31, height: 8 },
    "failure.reason": { x: 8, y: 43, width: 84, height: 10, backgroundColor: "#ffffff", padding: 12 },
    "failure.retry": { y: 60, height: 9 },
    "failure.support": { x: 8, y: 72, width: 84, height: 10, backgroundColor: "#ffffff", padding: 8 },
    "failure.disclosure": { y: 89, height: 5 },
  },
};

export function reflowPaytmFailureLayers(layers: PaytmLayer[], layout: PaytmFailurePreset["layout"], accentColor: string): PaytmLayer[] {
  return layers.map((item) => ({
    ...item,
    ...FAILURE_LAYOUT_POSITIONS[layout][item.id],
    ...(item.id === "failure.reason" && (layout === "card" || layout === "support") ? { borderColor: accentColor } : {}),
    ...(item.id === "failure.support" && layout === "support" ? { borderColor: accentColor } : {}),
    ...(item.id === "failure.title" && layout === "banner" ? { backgroundColor: accentColor, color: "#ffffff" } : {}),
  }));
}

function layersForFailure(definition: (typeof FAILURE_DEFINITIONS)[number]): PaytmLayer[] {
  const layers = BASE_FAILURE_LAYERS.map((item) => ({
    ...item,
    content: item.id === "failure.title" ? definition.statusTitle
      : item.id === "failure.reason" ? definition.reason
        : item.id === "failure.retry" ? definition.retryLabel
          : item.id === "failure.support" ? definition.supportText
            : item.content,
    iconName: item.id === "failure.icon" ? definition.iconName : item.iconName,
    color: item.id === "failure.icon" ? definition.accentColor : item.color,
  }));
  return reflowPaytmFailureLayers(layers, definition.layout, definition.accentColor);
}

export const DEFAULT_PAYTM_CONFIG: PaytmConfig = {
  version: 1,
  branding: { displayName: "", tagline: "A payment demo", logoPath: "", logoUrl: "", headerBackground: "#ffffff" },
  colors: { accent: "#137a68", background: "#f5f7f5", card: "#ffffff", text: "#152522", muted: "#65716d", success: "#17865a", error: "#b42318", warning: "#a36a00" },
  typography: { fontKey: "jakarta", baseSize: 15, headingWeight: 700 },
  layout: { cardRadius: 16, buttonRadius: 12, screenPadding: 16, navHeight: 64 },
  navigation: DEFAULT_NAVIGATION.map((item) => ({ ...item })),
  screens: DEFAULT_SCREENS,
  activeFailurePreset: "failed1",
  failurePresets: Object.fromEntries(FAILURE_DEFINITIONS.map(({ id, ...definition }) => [id, { ...definition, layers: layersForFailure({ id, ...definition }) }])) as Record<PaytmFailurePresetId, PaytmFailurePreset>,
};

const COLOR_KEYS = ["accent", "background", "card", "text", "muted", "success", "error", "warning"] as const;
const FONT_KEYS = ["system", "roboto", "manrope", "jakarta", "inter"] as const;
const ICON_NAMES = new Set([
  "House", "Send", "QrCode", "Clock3", "Wallet", "UserRound", "UserRoundPlus", "Users", "Smartphone", "Zap", "Search", "Bell", "Landmark", "ReceiptText", "ArrowRight", "ArrowLeft", "ScanLine", "ShieldCheck", "LockKeyhole", "CircleCheck", "CircleX", "Clock", "CircleAlert", "TriangleAlert", "Ban", "OctagonX", "CircleHelp", "RefreshCw", "CreditCard", "Building2", "Copy", "Share2",
]);
const ROUTES: ReadonlySet<string> = new Set(["/", "/profile", "/pay-anyone", "/scan", "/history", "/balance", "/statement", "/manage-accounts", "/alerts", "/to-bank", "/recharge", "/explore", "/insurance", "/travel", "/beneficiaries", "/beneficiaries/add", "/pay/amount", "/pay/pin"]);
const WEIGHTS = [400, 500, 600, 700, 800] as const;
const FAILURE_IDS: PaytmFailurePresetId[] = ["failed1", "failed2", "failed3", "failed4", "failed5", "failed6"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function color(value: unknown, fallback: string): string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function bounded(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

export function isRequiredPaytmDisclosure(layerId: string): boolean {
  return /(?:\.notice|\.disclosure)$/.test(layerId);
}

export function translatePaytmLayerGroup(
  layers: PaytmLayer[],
  selectedId: string,
  deltaX: number,
  deltaY: number,
  origins?: Record<string, { x: number; y: number }>,
): PaytmLayer[] {
  const selected = layers.find((item) => item.id === selectedId);
  if (!selected) return layers;
  const groupId = selected.groupId;
  return layers.map((item) => {
    const belongsToSelection = item.id === selectedId || (!!groupId && item.groupId === groupId);
    if (!belongsToSelection || item.locked || isRequiredPaytmDisclosure(item.id)) return item;
    const origin = origins?.[item.id];
    const baseX = origin?.x ?? item.x;
    const baseY = origin?.y ?? item.y;
    return {
      ...item,
      x: Math.max(0, Math.min(100 - item.width, baseX + deltaX)),
      y: Math.max(0, Math.min(100 - item.height, baseY + deltaY)),
    };
  });
}

function normalizeLayer(value: unknown, fallback: PaytmLayer): PaytmLayer {
  const source = isRecord(value) ? value : {};
  const rawKind = source.kind;
  const kinds: PaytmLayerKind[] = ["text", "card", "icon", "image", "field", "button", "value", "decoration"];
  const rawWeight = source.fontWeight;
  const binding = fallback.kind === "decoration" ? undefined : source.binding;
  const to = fallback.kind === "decoration" ? undefined : source.to;
  const requiredDisclosure = isRequiredPaytmDisclosure(fallback.id);
  const width = bounded(source.width, 4, 100, fallback.width);
  const height = bounded(source.height, 3, 100, fallback.height);
  const x = Math.min(100 - width, bounded(source.x, 0, 100, fallback.x));
  const y = Math.min(100 - height, bounded(source.y, 0, 100, fallback.y));
  return {
    ...fallback,
    label: typeof source.label === "string" ? source.label.slice(0, 60) : fallback.label,
    kind: typeof rawKind === "string" && kinds.includes(rawKind as PaytmLayerKind) ? rawKind as PaytmLayerKind : fallback.kind,
    content: requiredDisclosure ? fallback.content : typeof source.content === "string" ? source.content.slice(0, 400) : fallback.content,
    iconName: typeof source.iconName === "string" && ICON_NAMES.has(source.iconName) ? source.iconName : fallback.iconName,
    ...(typeof binding === "string" && ["appName", "customerName", "customerInitials", "accountName", "accountNumber", "balance", "recipient", "amount", "bank", "account", "senderBank", "senderAccount", "recipientLogo", "senderLogo", "remarks", "reference", "transactionId", "dateTime", "status", "paymentMethod"].includes(binding) ? { binding: binding as PaytmLayerBinding } : {}),
    ...(typeof to === "string" && ROUTES.has(to) ? { to: to as PaytmRoute } : {}),
    x: requiredDisclosure ? fallback.x : x,
    y: requiredDisclosure ? fallback.y : y,
    width: requiredDisclosure ? fallback.width : width,
    height: requiredDisclosure ? fallback.height : height,
    rotation: requiredDisclosure ? fallback.rotation : bounded(source.rotation, -180, 180, fallback.rotation),
    groupId: requiredDisclosure ? fallback.groupId : typeof source.groupId === "string" ? source.groupId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) : fallback.groupId,
    zIndex: requiredDisclosure ? 99 : bounded(source.zIndex, 0, 99, fallback.zIndex),
    visible: requiredDisclosure || source.visible !== false,
    locked: requiredDisclosure || source.locked === true,
    fontSize: bounded(source.fontSize, 8, 44, fallback.fontSize),
    fontKey: typeof source.fontKey === "string" && FONT_KEYS.includes(source.fontKey as (typeof FONT_KEYS)[number]) ? source.fontKey as PaytmLayer["fontKey"] : fallback.fontKey,
    fontWeight: typeof rawWeight === "number" && WEIGHTS.includes(rawWeight as (typeof WEIGHTS)[number]) ? rawWeight as PaytmLayer["fontWeight"] : fallback.fontWeight,
    italic: source.italic === true,
    letterSpacing: bounded(source.letterSpacing, -2, 20, 0),
    lineHeight: bounded(source.lineHeight, 0.7, 3, 1.2),
    maxWidth: bounded(source.maxWidth, 4, 100, 100),
    textWrap: source.textWrap === "nowrap" ? "nowrap" : "wrap",
    verticalAlign: source.verticalAlign === "center" || source.verticalAlign === "bottom" ? source.verticalAlign : "top",
    shadow: requiredDisclosure ? fallback.shadow : source.shadow === "soft" || source.shadow === "medium" || source.shadow === "strong" ? source.shadow : "none",
    color: requiredDisclosure ? fallback.color : color(source.color, fallback.color),
    backgroundColor: requiredDisclosure ? fallback.backgroundColor : source.backgroundColor === "transparent" ? "transparent" : color(source.backgroundColor, fallback.backgroundColor),
    borderColor: requiredDisclosure ? fallback.borderColor : source.borderColor === "transparent" ? "transparent" : color(source.borderColor, fallback.borderColor),
    borderWidth: requiredDisclosure ? fallback.borderWidth : bounded(source.borderWidth, 0, 8, fallback.borderWidth),
    borderRadius: bounded(source.borderRadius, 0, 48, fallback.borderRadius),
    padding: requiredDisclosure ? fallback.padding : bounded(source.padding, 0, 48, fallback.padding),
    margin: requiredDisclosure ? fallback.margin : bounded(source.margin, 0, 48, fallback.margin),
    align: requiredDisclosure ? fallback.align : source.align === "center" || source.align === "right" ? source.align : "left",
    iconSize: bounded(source.iconSize, 12, 72, fallback.iconSize),
  };
}

function normalizeLayers(value: unknown, defaults: PaytmLayer[]): PaytmLayer[] {
  if (!Array.isArray(value)) return defaults.map((item) => ({ ...item }));
  const byId = new Map<string, unknown>();
  for (const candidate of value) {
    if (isRecord(candidate) && typeof candidate.id === "string") byId.set(candidate.id, candidate);
  }
  const defaultIds = new Set(defaults.map((item) => item.id));
  const customIds = new Set<string>();
  const customLayers = value.flatMap((candidate): PaytmLayer[] => {
    if (!isRecord(candidate) || typeof candidate.id !== "string" || !candidate.id.startsWith("custom.") || defaultIds.has(candidate.id) || customIds.has(candidate.id) || candidate.kind !== "decoration") return [];
    customIds.add(candidate.id);
    const fallback = layer(candidate.id, typeof candidate.label === "string" ? candidate.label : "Custom decoration", "decoration", "New text", 5, 5, 30, 6);
    return [normalizeLayer(candidate, fallback)];
  }).slice(0, 40);
  return [...defaults.map((item) => normalizeLayer(byId.get(item.id), item)), ...customLayers];
}

function normalizeFailure(value: unknown, fallback: PaytmFailurePreset): PaytmFailurePreset {
  const source = isRecord(value) ? value : {};
  const layouts: PaytmFailurePreset["layout"][] = ["centered", "compact", "banner", "card", "steps", "support"];
  return {
    label: typeof source.label === "string" ? source.label.slice(0, 60) : fallback.label,
    layout: typeof source.layout === "string" && layouts.includes(source.layout as PaytmFailurePreset["layout"]) ? source.layout as PaytmFailurePreset["layout"] : fallback.layout,
    statusTitle: typeof source.statusTitle === "string" ? source.statusTitle.slice(0, 72) : fallback.statusTitle,
    reason: typeof source.reason === "string" ? source.reason.slice(0, 180) : fallback.reason,
    retryLabel: typeof source.retryLabel === "string" ? source.retryLabel.slice(0, 48) : fallback.retryLabel,
    supportText: typeof source.supportText === "string" ? source.supportText.slice(0, 160) : fallback.supportText,
    iconName: typeof source.iconName === "string" && ICON_NAMES.has(source.iconName) ? source.iconName : fallback.iconName,
    accentColor: color(source.accentColor, fallback.accentColor),
    layers: normalizeLayers(source.layers, fallback.layers),
  };
}

export function normalizePaytmConfig(input?: Partial<PaytmConfig> | null): PaytmConfig {
  const source: Partial<PaytmConfig> = input?.version === 1 ? input : {};
  const branding: Record<string, unknown> = isRecord(source.branding) ? source.branding : {};
  const colors: Record<string, unknown> = isRecord(source.colors) ? source.colors : {};
  const typography: Record<string, unknown> = isRecord(source.typography) ? source.typography : {};
  const layout: Record<string, unknown> = isRecord(source.layout) ? source.layout : {};
  const screensSource: Record<string, unknown> = isRecord(source.screens) ? source.screens : {};
  const failuresSource: Record<string, unknown> = isRecord(source.failurePresets) ? source.failurePresets : {};
  const screens = Object.fromEntries(Object.entries(DEFAULT_SCREENS).map(([key, defaults]) => [key, normalizeLayers(screensSource[key], defaults)])) as PaytmConfig["screens"];
  const failurePresets = Object.fromEntries(FAILURE_IDS.map((id) => [id, normalizeFailure(failuresSource[id], DEFAULT_PAYTM_CONFIG.failurePresets[id])])) as PaytmConfig["failurePresets"];
  const rawNavigation = Array.isArray(source.navigation) ? source.navigation : DEFAULT_NAVIGATION;
  const navigation = DEFAULT_NAVIGATION.map((fallback, index) => {
    const candidate = rawNavigation[index];
    const item: Record<string, unknown> = isRecord(candidate) ? candidate : {};
    return {
      id: fallback.id,
      label: typeof item.label === "string" ? item.label.slice(0, 24) : fallback.label,
      iconName: typeof item.iconName === "string" && ICON_NAMES.has(item.iconName) ? item.iconName : fallback.iconName,
      to: typeof item.to === "string" && ROUTES.has(item.to) ? item.to as PaytmRoute : fallback.to,
    };
  });
  const rawActive = source.activeFailurePreset;
  const activeFailurePreset = typeof rawActive === "string" && FAILURE_IDS.includes(rawActive as PaytmFailurePresetId) ? rawActive as PaytmFailurePresetId : DEFAULT_PAYTM_CONFIG.activeFailurePreset;
  const rawFont = typography.fontKey;
  const logoPath = typeof branding.logoPath === "string" && /^branding\/paytm-logo-[0-9a-f-]{36}\.(png|jpg|webp)$/.test(branding.logoPath) ? branding.logoPath : "";
  const logoUrl = typeof branding.logoUrl === "string" && /^https:\/\//i.test(branding.logoUrl) && branding.logoUrl.length <= 2048 ? branding.logoUrl : "";
  return {
    version: 1,
    branding: {
      displayName: typeof branding.displayName === "string" ? branding.displayName.slice(0, 48).trim() : "",
      tagline: typeof branding.tagline === "string" ? branding.tagline.slice(0, 100) : DEFAULT_PAYTM_CONFIG.branding.tagline,
      logoPath,
      logoUrl,
      headerBackground: color(branding.headerBackground, DEFAULT_PAYTM_CONFIG.branding.headerBackground),
    },
    colors: Object.fromEntries(COLOR_KEYS.map((key) => [key, color(colors[key], DEFAULT_PAYTM_CONFIG.colors[key])])) as PaytmConfig["colors"],
    typography: {
      fontKey: typeof rawFont === "string" && FONT_KEYS.includes(rawFont as (typeof FONT_KEYS)[number]) ? rawFont as PaytmConfig["typography"]["fontKey"] : DEFAULT_PAYTM_CONFIG.typography.fontKey,
      baseSize: bounded(typography.baseSize, 12, 24, DEFAULT_PAYTM_CONFIG.typography.baseSize),
      headingWeight: typeof typography.headingWeight === "number" && WEIGHTS.includes(typography.headingWeight as (typeof WEIGHTS)[number]) ? typography.headingWeight as PaytmConfig["typography"]["headingWeight"] : DEFAULT_PAYTM_CONFIG.typography.headingWeight,
    },
    layout: {
      cardRadius: bounded(layout.cardRadius, 0, 40, DEFAULT_PAYTM_CONFIG.layout.cardRadius),
      buttonRadius: bounded(layout.buttonRadius, 0, 40, DEFAULT_PAYTM_CONFIG.layout.buttonRadius),
      screenPadding: bounded(layout.screenPadding, 8, 32, DEFAULT_PAYTM_CONFIG.layout.screenPadding),
      navHeight: bounded(layout.navHeight, 52, 88, DEFAULT_PAYTM_CONFIG.layout.navHeight),
    },
    navigation,
    screens,
    activeFailurePreset,
    failurePresets,
  };
}

export function getPaytmScreenLayers(config: PaytmConfig, screen: PaytmScreenId): PaytmLayer[] {
  if (screen === "failed") return config.failurePresets[config.activeFailurePreset].layers;
  return config.screens[screen];
}