export const PAYTM_SCREEN_IDS = [
  "home",
  "pay-anyone",
  "scan-qr",
  "bank-transfer",
  "add-bank",
  "payment-confirmation",
  "history",
  "details",
  "success",
  "failed",
  "pending",
  "receipt",
  "navigation",
] as const;

export type PaytmScreenId = (typeof PAYTM_SCREEN_IDS)[number];
export type PaytmDesignerSectionId = PaytmScreenId | "branding" | "appearance" | "assets";
export type PaytmFailurePresetId = "failed1" | "failed2" | "failed3" | "failed4" | "failed5" | "failed6";
export type PaytmRoute = "/" | "/pay-anyone" | "/scan" | "/history" | "/manage-accounts" | "/alerts" | "/to-bank" | "/recharge" | "/beneficiaries" | "/beneficiaries/add" | "/pay/amount";
export type PaytmLayerKind = "text" | "card" | "icon" | "image" | "field" | "button" | "value";
export type PaytmLayerBinding = "appName" | "balance" | "recipient" | "amount" | "bank" | "account" | "reference" | "transactionId" | "dateTime" | "status" | "paymentMethod";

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
  zIndex: number;
  visible: boolean;
  locked: boolean;
  fontSize: number;
  fontKey: "system" | "roboto" | "manrope" | "jakarta" | "inter";
  fontWeight: 400 | 500 | 600 | 700 | 800;
  color: string;
  backgroundColor: string;
  borderColor: string;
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
  zIndex: 1,
  visible: true,
  locked: false,
  fontSize: 14,
  fontKey: "jakarta",
  fontWeight: 500,
  color: "#17212b",
  backgroundColor: "transparent",
  borderColor: "transparent",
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
    layer("home.appName", "App name", "text", "", 19, 3, 50, 7, { binding: "appName", fontSize: 19, fontWeight: 700 }),
    layer("home.profile", "Profile section", "button", "Profile", 76, 3, 19, 7, { iconName: "UserRound", align: "center", to: "/manage-accounts" }),
    layer("home.balanceCard", "Balance card", "card", "", 5, 13, 90, 17, { backgroundColor: "#e8f1fb", padding: 14 }),
    layer("home.balanceLabel", "Balance caption", "text", "Available balance · demo", 9, 15, 82, 5, { fontSize: 12 }),
    layer("home.balance", "Balance value", "value", "₹0.00", 9, 21, 82, 8, { binding: "balance", fontSize: 24, fontWeight: 700 }),
    layer("home.search", "Search shortcut", "button", "Search", 5, 33, 42, 8, { iconName: "Search", to: "/pay-anyone" }),
    layer("home.notification", "Notification shortcut", "button", "Notifications", 52, 33, 43, 8, { iconName: "Bell", to: "/alerts" }),
    layer("home.shortcutsTitle", "Payment shortcuts title", "text", "Pay & transfer", 5, 44, 90, 5, { fontSize: 17, fontWeight: 700 }),
    layer("home.payAnyone", "Pay anyone shortcut", "button", "Pay anyone", 5, 51, 42, 10, { iconName: "Send", to: "/pay-anyone", align: "center" }),
    layer("home.scan", "Scan QR shortcut", "button", "Scan any QR", 52, 51, 43, 10, { iconName: "QrCode", to: "/scan", align: "center" }),
    layer("home.bankTransfer", "Bank transfer shortcut", "button", "Bank transfer", 5, 63, 42, 10, { iconName: "Landmark", to: "/to-bank", align: "center" }),
    layer("home.bills", "Recharge and bills", "button", "Recharge & bills", 52, 63, 43, 10, { iconName: "ReceiptText", to: "/recharge", align: "center" }),
    layer("home.promo", "Promotional banner", "card", "Demo offers · sample content", 5, 78, 90, 12, { backgroundColor: "#edf5ff", padding: 10 }),
    layer("home.notice", "Simulation notice", "text", "Demo interface · simulated payments only", 5, 94, 90, 5, { fontSize: 9, align: "center" }),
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
  history: [
    layer("history.header", "Page title", "text", "Transaction history", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("history.notice", "Simulation notice", "text", "SIMULATED TRANSACTIONS · NOT BANK CONFIRMED", 5, 15, 90, 5, { fontSize: 9, align: "center" }),
    layer("history.search", "Search field", "field", "Search transactions", 5, 24, 90, 8),
    layer("history.row.name", "Recipient name", "value", "Preview recipient", 7, 37, 52, 6, { binding: "recipient", fontWeight: 600 }),
    layer("history.row.amount", "Amount", "value", "₹0.00", 63, 37, 30, 6, { binding: "amount", align: "right", fontWeight: 700 }),
    layer("history.row.status", "Status label", "value", "Test status", 7, 45, 40, 5, { binding: "status", fontSize: 11 }),
    layer("history.row.date", "Date and time", "value", "Date · time", 50, 45, 43, 5, { binding: "dateTime", fontSize: 10, align: "right" }),
    layer("history.more", "View all action", "button", "Transaction details", 5, 56, 90, 8, { iconName: "ReceiptText", align: "center" }),
  ],
  details: [
    layer("details.header", "Page title", "text", "Transaction details", 5, 5, 90, 7, { fontSize: 22, fontWeight: 700 }),
    layer("details.recipient", "Recipient name", "value", "Preview recipient", 5, 17, 90, 7, { binding: "recipient", fontSize: 18, fontWeight: 700 }),
    layer("details.amount", "Amount", "value", "₹0.00", 5, 27, 90, 9, { binding: "amount", fontSize: 28, fontWeight: 700 }),
    layer("details.status", "Status label", "value", "Test status", 5, 39, 90, 6, { binding: "status", align: "center" }),
    layer("details.bank", "Bank information", "value", "Recipient bank", 5, 50, 90, 6, { binding: "bank" }),
    layer("details.account", "Masked account", "value", "•••• 1234", 5, 59, 90, 6, { binding: "account" }),
    layer("details.reference", "Reference number", "value", "Test reference", 5, 68, 90, 6, { binding: "reference" }),
    layer("details.transactionId", "Transaction ID", "value", "Test transaction ID", 5, 77, 90, 6, { binding: "transactionId" }),
    layer("details.notice", "Simulation notice", "text", "TEST TRANSACTION · NOT BANK CONFIRMED", 5, 89, 90, 5, { fontSize: 9, align: "center" }),
  ],
  success: [
    layer("success.icon", "Success icon", "icon", "", 38, 6, 24, 10, { iconName: "CircleCheck", iconSize: 50, align: "center", color: "#117d59" }),
    layer("success.title", "Success status", "text", "Payment successful · test", 5, 20, 90, 7, { fontSize: 20, fontWeight: 700, align: "center" }),
    layer("success.amount", "Amount", "value", "₹0.00", 5, 31, 90, 9, { binding: "amount", fontSize: 30, fontWeight: 700, align: "center" }),
    layer("success.recipient", "Recipient", "value", "Preview recipient", 5, 43, 90, 7, { binding: "recipient", align: "center" }),
    layer("success.dateTime", "Date and time", "value", "Date · time", 5, 53, 90, 6, { binding: "dateTime", align: "center" }),
    layer("success.view", "View details action", "button", "View transaction details", 5, 66, 90, 9, { iconName: "ReceiptText", align: "center" }),
    layer("success.notice", "Simulation notice", "text", "SIMULATED · NOT BANK CONFIRMED", 5, 84, 90, 6, { fontSize: 10, align: "center" }),
  ],
  pending: [
    layer("pending.icon", "Pending icon", "icon", "", 38, 7, 24, 10, { iconName: "Clock3", iconSize: 48, align: "center", color: "#a36a00" }),
    layer("pending.title", "Pending status", "text", "Payment pending · test", 5, 21, 90, 7, { fontSize: 20, fontWeight: 700, align: "center" }),
    layer("pending.amount", "Amount", "value", "₹0.00", 5, 32, 90, 9, { binding: "amount", fontSize: 28, fontWeight: 700, align: "center" }),
    layer("pending.recipient", "Recipient", "value", "Preview recipient", 5, 44, 90, 6, { binding: "recipient", align: "center" }),
    layer("pending.explanation", "Pending explanation", "text", "This demo status is not a bank confirmation.", 8, 56, 84, 9, { fontSize: 12, align: "center" }),
    layer("pending.history", "View history action", "button", "Check history", 5, 70, 90, 9, { iconName: "Clock3", align: "center" }),
    layer("pending.notice", "Simulation notice", "text", "TEST TRANSACTION · NOT BANK CONFIRMED", 5, 87, 90, 5, { fontSize: 9, align: "center" }),
  ],
  receipt: [
    layer("receipt.brand", "Receipt branding", "text", "", 5, 4, 90, 6, { binding: "appName", fontSize: 16, fontWeight: 700, align: "center" }),
    layer("receipt.status", "Status label", "value", "Test status", 5, 13, 90, 6, { binding: "status", align: "center" }),
    layer("receipt.amount", "Amount", "value", "₹0.00", 5, 23, 90, 9, { binding: "amount", fontSize: 28, fontWeight: 700, align: "center" }),
    layer("receipt.recipient", "Recipient", "value", "Preview recipient", 5, 35, 90, 6, { binding: "recipient", align: "center" }),
    layer("receipt.bank", "Bank information", "value", "Recipient bank", 5, 47, 90, 6, { binding: "bank" }),
    layer("receipt.account", "Masked account", "value", "•••• 1234", 5, 56, 90, 6, { binding: "account" }),
    layer("receipt.reference", "Reference number", "value", "Test reference", 5, 65, 90, 6, { binding: "reference" }),
    layer("receipt.transactionId", "Transaction ID", "value", "Test transaction ID", 5, 74, 90, 6, { binding: "transactionId" }),
    layer("receipt.paymentMethod", "Payment method", "value", "Test payment method", 5, 82, 90, 5, { binding: "paymentMethod", fontSize: 11 }),
    layer("receipt.disclosure", "Simulation disclosure", "text", "TEST RECEIPT · NOT BANK CONFIRMED", 5, 91, 90, 5, { fontSize: 9, align: "center" }),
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
  layer("failure.amount", "Amount", "value", "₹0.00", 5, 32, 90, 8, { binding: "amount", fontSize: 26, fontWeight: 700, align: "center" }),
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
    "failure.amount": { y: 23, height: 7 },
    "failure.reason": { x: 5, y: 35, width: 90, height: 8, align: "left" },
    "failure.retry": { y: 52, height: 8 },
    "failure.support": { x: 5, y: 66, width: 90, height: 7, align: "left" },
    "failure.disclosure": { y: 86, height: 5 },
  },
  banner: {
    "failure.icon": { x: 5, y: 8, width: 14, height: 10 },
    "failure.title": { x: 22, y: 8, width: 72, height: 10, align: "left", backgroundColor: "#b42318", color: "#ffffff" },
    "failure.amount": { x: 5, y: 23, width: 90, height: 8, align: "left" },
    "failure.reason": { x: 5, y: 37, width: 90, height: 9, align: "left" },
    "failure.retry": { y: 57, height: 9 },
    "failure.support": { y: 72, height: 7, align: "left" },
  },
  card: {
    "failure.title": { x: 5, y: 17, width: 90, height: 8 },
    "failure.amount": { y: 29, height: 9 },
    "failure.reason": { x: 8, y: 42, width: 84, height: 15, backgroundColor: "#ffffff", borderRadius: 16, padding: 14 },
    "failure.retry": { y: 63, height: 9 },
    "failure.support": { y: 77, height: 7 },
  },
  steps: {
    "failure.icon": { x: 5, y: 7, width: 14, height: 8 },
    "failure.title": { x: 22, y: 7, width: 72, height: 8, align: "left" },
    "failure.amount": { y: 19, height: 8 },
    "failure.reason": { x: 8, y: 32, width: 84, height: 9 },
    "failure.retry": { y: 49, height: 8 },
    "failure.support": { y: 63, height: 7 },
    "failure.disclosure": { y: 82, height: 6 },
  },
  support: {
    "failure.icon": { x: 38, y: 5, width: 24, height: 9 },
    "failure.title": { x: 5, y: 17, width: 90, height: 7 },
    "failure.amount": { y: 28, height: 8 },
    "failure.reason": { x: 8, y: 40, width: 84, height: 10, backgroundColor: "#ffffff", padding: 12 },
    "failure.retry": { y: 58, height: 9 },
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
  colors: { accent: "#1756a9", background: "#f3f6fb", card: "#ffffff", text: "#17212b", muted: "#64748b", success: "#117d59", error: "#b42318", warning: "#a36a00" },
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
  "House", "Send", "QrCode", "Clock3", "Wallet", "UserRound", "UserRoundPlus", "Search", "Bell", "Landmark", "ReceiptText", "ArrowRight", "ArrowLeft", "ScanLine", "ShieldCheck", "LockKeyhole", "CircleCheck", "CircleX", "Clock", "CircleAlert", "TriangleAlert", "Ban", "OctagonX", "CircleHelp", "RefreshCw", "CreditCard", "Building2", "Copy", "Share2",
]);
const ROUTES: ReadonlySet<string> = new Set(["/", "/pay-anyone", "/scan", "/history", "/manage-accounts", "/alerts", "/to-bank", "/recharge", "/beneficiaries", "/beneficiaries/add", "/pay/amount"]);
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

function normalizeLayer(value: unknown, fallback: PaytmLayer): PaytmLayer {
  const source = isRecord(value) ? value : {};
  const rawKind = source.kind;
  const kinds: PaytmLayerKind[] = ["text", "card", "icon", "image", "field", "button", "value"];
  const rawWeight = source.fontWeight;
  const binding = source.binding;
  const to = source.to;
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
    ...(typeof binding === "string" && ["appName", "balance", "recipient", "amount", "bank", "account", "reference", "transactionId", "dateTime", "status", "paymentMethod"].includes(binding) ? { binding: binding as PaytmLayerBinding } : {}),
    ...(typeof to === "string" && ROUTES.has(to) ? { to: to as PaytmRoute } : {}),
    x: requiredDisclosure ? fallback.x : x,
    y: requiredDisclosure ? fallback.y : y,
    width: requiredDisclosure ? fallback.width : width,
    height: requiredDisclosure ? fallback.height : height,
    zIndex: requiredDisclosure ? 99 : bounded(source.zIndex, 0, 99, fallback.zIndex),
    visible: requiredDisclosure || source.visible !== false,
    locked: requiredDisclosure || source.locked === true,
    fontSize: bounded(source.fontSize, 8, 44, fallback.fontSize),
    fontKey: typeof source.fontKey === "string" && FONT_KEYS.includes(source.fontKey as (typeof FONT_KEYS)[number]) ? source.fontKey as PaytmLayer["fontKey"] : fallback.fontKey,
    fontWeight: typeof rawWeight === "number" && WEIGHTS.includes(rawWeight as (typeof WEIGHTS)[number]) ? rawWeight as PaytmLayer["fontWeight"] : fallback.fontWeight,
    color: requiredDisclosure ? fallback.color : color(source.color, fallback.color),
    backgroundColor: requiredDisclosure ? fallback.backgroundColor : source.backgroundColor === "transparent" ? "transparent" : color(source.backgroundColor, fallback.backgroundColor),
    borderColor: requiredDisclosure ? fallback.borderColor : source.borderColor === "transparent" ? "transparent" : color(source.borderColor, fallback.borderColor),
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
  return defaults.map((item) => normalizeLayer(byId.get(item.id), item));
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