export const PHONE_PE_EDITOR_SCREENS = ["home", "history", "details", "success", "receipt", "navigation"] as const;
export type PhonePeEditorScreen = (typeof PHONE_PE_EDITOR_SCREENS)[number];

export const PHONE_PE_EDITOR_VIEWPORTS = ["smallMobile", "standardMobile", "largeMobile", "tablet", "desktop"] as const;
export type PhonePeEditorViewport = (typeof PHONE_PE_EDITOR_VIEWPORTS)[number];

const REQUIRED_DISCLOSURES = new Set([
  "home.disclosure",
  "home.hero.demoNotice",
  "home.promo.disclosure",
  "history.notice",
  "details.header",
  "details.disclosure",
  "details.disclosure.simulation",
  "success.banner",
  "success.disclosure",
  "receipt.card",
  "receipt.disclosure",
  "receipt.disclosure.simulation",
]);

export function isRequiredPhonePeDisclosure(id: string): boolean {
  return REQUIRED_DISCLOSURES.has(id);
}

export type PhonePeEditorElement = {
  label?: string;
  content?: string;
  x?: number;
  y?: number;
  xUnit?: "px" | "%";
  yUnit?: "px" | "%";
  width?: number;
  widthUnit?: "auto" | "px" | "%";
  height?: number;
  heightUnit?: "px" | "%";
  margin?: number;
  padding?: number;
  align?: "start" | "center" | "end" | "stretch";
  verticalAlign?: "start" | "center" | "end";
  rotation?: number;
  zIndex?: number;
  groupId?: string;
  visible?: boolean;
  locked?: boolean;
  duplicateCount?: number;
  fontSize?: number;
  fontWeight?: number;
  fontFamily?: string;
  italic?: boolean;
  maxWidth?: number;
  textWrap?: "wrap" | "nowrap";
  letterSpacing?: number;
  lineHeight?: number;
  textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
  textDecoration?: "none" | "underline" | "line-through";
  imageFit?: "contain" | "cover" | "fill";
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderRadius?: number;
  shadow?: "none" | "sm" | "md" | "lg";
};

export type PhonePeEditorConfig = {
  version: 1;
  elements: Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>>;
  overrides: Partial<Record<PhonePeEditorViewport, Partial<Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>>>>>;
};

export type PhonePeEditorLayer = { id: string; label: string; kind: "section" | "text" | "content"; movable?: boolean };

export const PHONE_PE_EDITOR_LAYERS: Record<PhonePeEditorScreen, PhonePeEditorLayer[]> = {
  home: [
    { id: "home.hero", label: "Promotional header", kind: "section" },
    { id: "home.brand", label: "Application branding", kind: "content" },
    { id: "home.brand.logo", label: "Application logo", kind: "content" },
    { id: "home.brand.name", label: "Application name text", kind: "text" },
    { id: "home.brand.tagline", label: "Application tagline", kind: "text" },
    { id: "home.help", label: "Help shortcut", kind: "content" },
    { id: "home.help.icon", label: "Help icon", kind: "content" },
    { id: "home.eyebrow", label: "Header eyebrow", kind: "text" },
    { id: "home.title", label: "Header title", kind: "text" },
    { id: "home.subtitle", label: "Header subtitle", kind: "text" },
    { id: "home.heroButton", label: "Header button", kind: "content" },
    { id: "home.heroButton.label", label: "Header button label", kind: "text" },
    { id: "home.heroButton.icon", label: "Header button icon", kind: "content" },
    { id: "home.balanceLabel", label: "Demo balance notice", kind: "text" },
    { id: "home.hero.demoNotice", label: "Demo promotion notice", kind: "text" },
    { id: "home.search", label: "Search shortcut", kind: "content" },
    { id: "home.search.icon", label: "Search icon", kind: "content" },
    { id: "home.notifications", label: "Notifications shortcut", kind: "content" },
    { id: "home.notifications.icon", label: "Notification icon", kind: "content" },
    { id: "home.transfers", label: "Money transfers", kind: "section" },
    { id: "home.transferActions", label: "Transfer shortcuts", kind: "content" },
    { id: "home.offers", label: "Featured offers", kind: "section" },
    { id: "home.promo", label: "Promotion card", kind: "content" },
    { id: "home.bills", label: "Recharge and bills", kind: "section" },
    { id: "home.loans", label: "Loans", kind: "section" },
    { id: "home.metals", label: "Metals", kind: "section" },
    { id: "home.disclosure", label: "Demo disclosure", kind: "text" },
    { id: "home.transfersTitle", label: "Money transfer heading", kind: "text" },
    { id: "home.transfers.action", label: "Transfer section action", kind: "text" },
    { id: "home.offersTitle", label: "Offers heading", kind: "text" },
    { id: "home.offers.action", label: "Offers section action", kind: "text" },
    { id: "home.billsTitle", label: "Recharge heading", kind: "text" },
    { id: "home.bills.action", label: "Bills section action", kind: "text" },
    { id: "home.bills.moreLabel", label: "Bills more label", kind: "text" },
    { id: "home.loansTitle", label: "Loans heading", kind: "text" },
    { id: "home.loans.action", label: "Loans section action", kind: "text" },
    { id: "home.loans.moreLabel", label: "Loans more label", kind: "text" },
    { id: "home.metalsTitle", label: "Metals heading", kind: "text" },
    { id: "home.metals.action", label: "Metals section action", kind: "text" },
    { id: "home.promo.title", label: "Promotion title", kind: "text" },
    { id: "home.promo.subtitle", label: "Promotion subtitle", kind: "text" },
    { id: "home.promo.disclosure", label: "Promotion demo disclosure", kind: "text" },
    { id: "home.balance.amount", label: "Balance amount", kind: "content" },
    { id: "home.latestReference", label: "Latest transaction reference", kind: "content" },
    { id: "home.latestReference.name", label: "Latest transaction recipient", kind: "text" },
    { id: "home.latestReference.value", label: "Latest application reference", kind: "text" },
    { id: "home.balance.button", label: "Check balance button", kind: "text" },
    { id: "home.bill.mobile.icon", label: "Mobile recharge icon", kind: "content" },
    { id: "home.bill.mobile.label", label: "Mobile recharge label", kind: "text" },
    { id: "home.bill.electricity.icon", label: "Electricity icon", kind: "content" },
    { id: "home.bill.electricity.label", label: "Electricity label", kind: "text" },
    { id: "home.bill.loan.icon", label: "Loan icon", kind: "content" },
    { id: "home.bill.loan.label", label: "Loan label", kind: "text" },
    { id: "home.bill.rent.icon", label: "Rent icon", kind: "content" },
    { id: "home.bill.rent.label", label: "Rent label", kind: "text" },
    { id: "home.bills.simDelivery.icon", label: "SIM card illustration", kind: "content" },
    { id: "home.bills.simDelivery", label: "SIM delivery demo card", kind: "content" },
    { id: "home.bills.simDelivery.title", label: "SIM delivery demo title", kind: "text" },
    { id: "home.bills.simDelivery.notice", label: "SIM delivery disclosure", kind: "text" },
    { id: "home.bills.simDelivery.moreLabel", label: "More services label", kind: "text" },
    { id: "home.loan.personal.icon", label: "Personal loan icon", kind: "content" },
    { id: "home.loan.personal.label", label: "Personal loan label", kind: "text" },
    { id: "home.loan.mutual.icon", label: "Mutual funds loan icon", kind: "content" },
    { id: "home.loan.mutual.label", label: "Mutual funds loan label", kind: "text" },
    { id: "home.loan.gold.icon", label: "Gold loan icon", kind: "content" },
    { id: "home.loan.gold.label", label: "Gold loan label", kind: "text" },
    { id: "home.loan.score.icon", label: "Credit score icon", kind: "content" },
    { id: "home.loan.score.label", label: "Credit score label", kind: "text" },
    { id: "home.metal.gold.icon", label: "Gold icon", kind: "content" },
    { id: "home.metal.gold.label", label: "Gold label", kind: "text" },
    { id: "home.metal.silver.icon", label: "Silver icon", kind: "content" },
    { id: "home.metal.silver.label", label: "Silver label", kind: "text" },
    { id: "home.metal.platinum.icon", label: "Platinum icon", kind: "content" },
    { id: "home.metal.platinum.label", label: "Platinum label", kind: "text" },
  ],
  history: [
    { id: "history.heading", label: "History heading", kind: "section" },
    { id: "history.help", label: "Help shortcut", kind: "content" },
    { id: "history.help.icon", label: "Help icon", kind: "content" },
    { id: "history.statement", label: "Statement download", kind: "content" },
    { id: "history.search", label: "Search and filters", kind: "content" },
    { id: "history.notice", label: "Simulation notice", kind: "text" },
    { id: "history.transactions", label: "Transaction list", kind: "section" },
    { id: "history.month.summary", label: "Monthly summary row", kind: "content" },
    { id: "history.heading.text", label: "History title text", kind: "text" },
    { id: "history.search.icon", label: "Search icon", kind: "content" },
    { id: "history.search.input", label: "Search field", kind: "content" },
    { id: "history.filter.icon", label: "Filter icon", kind: "content" },
    { id: "history.statement.icon", label: "Statements icon", kind: "content" },
    { id: "history.statement.label", label: "Statements label", kind: "text" },
    { id: "history.month.heading", label: "Month heading", kind: "text" },
    { id: "history.month.total", label: "Monthly total", kind: "content" },
    { id: "history.month.chevron", label: "Month total chevron", kind: "content" },
    { id: "history.row.receiverLogo", label: "Recipient bank logo", kind: "content" },
    { id: "history.row", label: "Transaction row", kind: "content" },
    { id: "history.row.direction", label: "Payment direction label", kind: "text" },
    { id: "history.row.recipientName", label: "Recipient name", kind: "content" },
    { id: "history.row.recipientAccount", label: "Masked recipient account", kind: "text" },
    { id: "history.row.recipientUpiId", label: "Recipient UPI ID", kind: "text" },
    { id: "history.row.recipientBank", label: "Recipient bank name", kind: "text" },
    { id: "history.row.paymentMethod", label: "UPI payment method", kind: "text" },
    { id: "history.row.date", label: "Relative or absolute transaction date", kind: "content" },
    { id: "history.row.reference", label: "Application transaction reference", kind: "text" },
    { id: "history.row.time", label: "Transaction time", kind: "content" },
    { id: "history.row.debitedLabel", label: "Debit or credit account label", kind: "text" },
    { id: "history.row.senderLogo", label: "Sender or receiving bank logo", kind: "content" },
    { id: "history.row.senderBank", label: "Sender or receiving bank name", kind: "text" },
    { id: "history.row.senderAccount", label: "Masked sender or receiving account", kind: "text" },
    { id: "history.row.amount", label: "Transaction amount", kind: "content" },
    { id: "history.row.status", label: "Transaction status", kind: "content" },
    { id: "history.row.statusIcon", label: "Transaction status icon", kind: "content" },
    { id: "history.row.statusLabel", label: "Transaction status label", kind: "content" },
  ],
  details: [
    { id: "details.header", label: "Header background", kind: "section", movable: false },
    { id: "details.card", label: "Transaction details card", kind: "section", movable: false },
    { id: "details.recipient", label: "Recipient and amount", kind: "content", movable: false },
    { id: "details.account", label: "Banking name row", kind: "content", movable: false },
    { id: "details.transfer", label: "Transfer details", kind: "content", movable: false },
    { id: "details.actions", label: "Transaction actions", kind: "content", movable: false },
    { id: "details.support", label: "Support information", kind: "content", movable: false },
    { id: "details.disclosure", label: "Simulation disclosure", kind: "content", movable: false },
    { id: "details.back", label: "Back button", kind: "content", movable: false },
    { id: "details.back.icon", label: "Back arrow icon", kind: "content" },
    { id: "details.location.icon", label: "Transaction location icon", kind: "content" },
    { id: "details.status", label: "Header title", kind: "text" },
    { id: "details.dateTime", label: "Header date and time", kind: "content" },
    { id: "details.recipient.heading", label: "Paid To heading", kind: "text" },
    { id: "details.recipient.logo", label: "Recipient bank logo", kind: "content" },
    { id: "details.recipient.name", label: "Recipient name", kind: "content" },
    { id: "details.recipient.account", label: "Recipient account", kind: "content" },
    { id: "details.recipient.bank", label: "Recipient bank name", kind: "content" },
    { id: "details.recipient.amount", label: "Transaction amount", kind: "content" },
    { id: "details.account.holderLabel", label: "Banking name label", kind: "text" },
    { id: "details.account.holderColon", label: "Banking name separator", kind: "text" },
    { id: "details.account.holder", label: "Masked bank account value", kind: "content" },
    { id: "details.transfer.heading", label: "Transfer details heading", kind: "text" },
    { id: "details.transfer.icon", label: "Transfer details icon", kind: "content" },
    { id: "details.transfer.chevron", label: "Transfer details chevron", kind: "content" },
    { id: "details.transaction.label", label: "Application reference label", kind: "text" },
    { id: "details.transaction.value", label: "Application reference value", kind: "content" },
    { id: "details.transaction.copy", label: "Application reference copy button", kind: "content" },
    { id: "details.source.label", label: "Debited From label", kind: "text" },
    { id: "details.source.logo", label: "Sender bank logo", kind: "content" },
    { id: "details.source.bank", label: "Sender bank name", kind: "content" },
    { id: "details.source.account", label: "Sender account number", kind: "content" },
    { id: "details.source.amount", label: "Debited amount", kind: "content" },
    { id: "details.reference.label", label: "Test Reference ID label", kind: "text" },
    { id: "details.reference.value", label: "Test Reference ID value", kind: "content" },
    { id: "details.reference.copy", label: "Test Reference ID copy button", kind: "content" },
    { id: "details.action.sendAgain", label: "Send again action", kind: "content" },
    { id: "details.action.sendAgain.icon", label: "Send again icon", kind: "content" },
    { id: "details.action.sendAgain.label", label: "Send again label", kind: "text" },
    { id: "details.action.history", label: "History action", kind: "content" },
    { id: "details.action.history.icon", label: "History icon", kind: "content" },
    { id: "details.action.history.label", label: "History label", kind: "text" },
    { id: "details.action.split", label: "Split expense action", kind: "content" },
    { id: "details.action.split.icon", label: "Split expense icon", kind: "content" },
    { id: "details.action.split.label", label: "Split expense label", kind: "text" },
    { id: "details.action.share", label: "Share receipt action", kind: "content" },
    { id: "details.splitCalculator", label: "Equal split calculator", kind: "section" },
    { id: "details.splitCalculator.people", label: "Split participant count", kind: "content" },
    { id: "details.splitCalculator.summary", label: "Equal split estimate", kind: "content" },
    { id: "details.splitCalculator.disclosure", label: "Split simulation disclosure", kind: "text" },
    { id: "details.action.share.icon", label: "Share receipt icon", kind: "content" },
    { id: "details.action.share.label", label: "Share receipt label", kind: "text" },
    { id: "details.support.title", label: "Support title", kind: "text" },
    { id: "details.support.icon", label: "Support icon", kind: "content" },
    { id: "details.support.arrow", label: "Support arrow", kind: "content" },
    { id: "details.disclosure.brand", label: "Application footer brand", kind: "content" },
    { id: "details.disclosure.simulation", label: "Simulation disclosure", kind: "text" },
  ],
  success: [
    { id: "success.banner", label: "Payment result header", kind: "section" },
    { id: "success.brand.logo", label: "Application logo", kind: "content" },
    { id: "success.brand.name", label: "Application name text", kind: "text" },
    { id: "success.brand.tagline", label: "Application tagline", kind: "text" },
    { id: "success.recipient", label: "Recipient and amount", kind: "content" },
    { id: "success.account", label: "Recipient account", kind: "content" },
    { id: "success.transfer", label: "Transfer details", kind: "content" },
    { id: "success.actions", label: "Transaction actions", kind: "content" },
    { id: "success.support", label: "Support information", kind: "content" },
    { id: "success.security", label: "Security information", kind: "content" },
    { id: "success.disclosure", label: "Simulation disclosure", kind: "content" },
    { id: "success.status", label: "Success status heading", kind: "content" },
    { id: "success.dateTime", label: "Success date and time", kind: "content" },
    { id: "success.dateTime.label", label: "Date and time label", kind: "text" },
    { id: "success.dateTime.value", label: "Date and time value", kind: "content" },
    { id: "success.paymentMethod.label", label: "Payment method label", kind: "text" },
    { id: "success.paymentMethod.value", label: "Payment method value", kind: "content" },
    { id: "success.statusRow.label", label: "Status label", kind: "text" },
    { id: "success.statusRow.value", label: "Status value", kind: "content" },
    { id: "success.account.holderLabel", label: "Banking name label", kind: "text" },
    { id: "success.account.holder", label: "Banking name value", kind: "content" },
    { id: "success.account.numberLabel", label: "Account label", kind: "text" },
    { id: "success.account.number", label: "Masked account value", kind: "content" },
    { id: "success.account.verification", label: "Demo verification note", kind: "text" },
    { id: "success.transfer.icon", label: "Transfer details icon", kind: "content" },
    { id: "success.icon", label: "Payment result icon", kind: "content" },
    { id: "success.recipient.heading", label: "Paid To heading", kind: "text" },
    { id: "success.recipient.logo", label: "Recipient bank logo", kind: "content" },
    { id: "success.recipient.name", label: "Recipient name", kind: "content" },
    { id: "success.recipient.account", label: "Recipient account", kind: "content" },
    { id: "success.recipient.bank", label: "Recipient bank name", kind: "content" },
    { id: "success.recipient.amount", label: "Transaction amount", kind: "content" },
    { id: "success.transfer.heading", label: "Transfer details heading", kind: "text" },
    { id: "success.transaction.label", label: "Transaction ID label", kind: "text" },
    { id: "success.transaction.value", label: "Transaction ID value", kind: "content" },
    { id: "success.transaction.copy", label: "Transaction ID copy button", kind: "content" },
    { id: "success.source.label", label: "Debited From label", kind: "text" },
    { id: "success.source.logo", label: "Sender bank logo", kind: "content" },
    { id: "success.source.bank", label: "Sender bank name", kind: "content" },
    { id: "success.source.account", label: "Sender account number", kind: "content" },
    { id: "success.source.amount", label: "Debited amount", kind: "content" },
    { id: "success.reference.label", label: "UTR label", kind: "text" },
    { id: "success.reference.value", label: "UTR value", kind: "content" },
    { id: "success.reference.copy", label: "UTR copy button", kind: "content" },
    { id: "success.action.sendAgain", label: "Send again action", kind: "content" },
    { id: "success.action.sendAgain.icon", label: "Send again icon", kind: "content" },
    { id: "success.action.sendAgain.label", label: "Send again label", kind: "text" },
    { id: "success.action.history", label: "History action", kind: "content" },
    { id: "success.action.history.icon", label: "History icon", kind: "content" },
    { id: "success.action.history.label", label: "History label", kind: "text" },
    { id: "success.action.split", label: "Split expense action", kind: "content" },
    { id: "success.action.split.icon", label: "Split expense icon", kind: "content" },
    { id: "success.action.split.label", label: "Split expense label", kind: "text" },
    { id: "success.action.share", label: "Share receipt action", kind: "content" },
    { id: "success.action.share.icon", label: "Share receipt icon", kind: "content" },
    { id: "success.action.share.label", label: "Share receipt label", kind: "text" },
    { id: "success.support.title", label: "Support title", kind: "text" },
    { id: "success.support.description", label: "Support description", kind: "text" },
    { id: "success.security.title", label: "Security card title", kind: "text" },
    { id: "success.security.description", label: "Security card description", kind: "text" },
    { id: "success.security.action", label: "Security card action", kind: "text" },
    { id: "success.disclosure.brand", label: "Footer brand name", kind: "content" },
    { id: "success.disclosure.simulation", label: "Simulation disclosure", kind: "text" },
    { id: "success.disclosure.footer", label: "Additional footer text", kind: "text" },
    { id: "success.done", label: "Done button", kind: "content" },
    { id: "success.done.label", label: "Done button label", kind: "text" },
  ],
  receipt: [
    { id: "receipt.card", label: "Receipt card", kind: "section" },
    { id: "receipt.header", label: "Receipt result and amount", kind: "content" },
    { id: "receipt.recipient", label: "Recipient bank details", kind: "content" },
    { id: "receipt.source", label: "Source bank details", kind: "content" },
    { id: "receipt.transaction", label: "Reference details", kind: "content" },
    { id: "receipt.transactionId.label", label: "Transaction ID label", kind: "text" },
    { id: "receipt.transactionId.value", label: "Transaction ID value", kind: "content" },
    { id: "receipt.reference.label", label: "Reference label", kind: "text" },
    { id: "receipt.reference.value", label: "Reference number", kind: "content" },
    { id: "receipt.disclosure", label: "Receipt simulation notice", kind: "content" },
    { id: "receipt.brand", label: "Brand name", kind: "content" },
    { id: "receipt.status", label: "Receipt status", kind: "content" },
    { id: "receipt.statusRow", label: "Receipt status row", kind: "content" },
    { id: "receipt.dateTime", label: "Receipt date and time", kind: "content" },
    { id: "receipt.paymentMethod", label: "Receipt payment method", kind: "content" },
    { id: "receipt.actions.share", label: "Share receipt button", kind: "content" },
    { id: "receipt.amount", label: "Receipt amount", kind: "content" },
    { id: "receipt.header.name", label: "Receipt recipient name", kind: "content" },
    { id: "receipt.header.dateTime", label: "Receipt header date and time", kind: "content" },
    { id: "receipt.recipient.logo", label: "Recipient bank logo", kind: "content" },
    { id: "receipt.recipient.direction", label: "Recipient direction label", kind: "text" },
    { id: "receipt.recipient.name", label: "Recipient name", kind: "content" },
    { id: "receipt.recipient.account", label: "Recipient account", kind: "content" },
    { id: "receipt.recipient.bank", label: "Recipient bank name", kind: "content" },
    { id: "receipt.source.logo", label: "Sender bank logo", kind: "content" },
    { id: "receipt.source.label", label: "Debited From label", kind: "text" },
    { id: "receipt.source.bank", label: "Sender bank name", kind: "content" },
    { id: "receipt.source.account", label: "Sender account number", kind: "content" },
    { id: "receipt.dateTime.label", label: "Date and time label", kind: "text" },
    { id: "receipt.dateTime.value", label: "Date and time value", kind: "content" },
    { id: "receipt.paymentMethod.label", label: "Payment method label", kind: "text" },
    { id: "receipt.paymentMethod.value", label: "Payment method value", kind: "content" },
    { id: "receipt.status.value", label: "Status value", kind: "content" },
    { id: "receipt.disclosure.brand", label: "Receipt brand name", kind: "content" },
    { id: "receipt.disclosure.simulation", label: "Receipt simulation notice", kind: "text" },
    { id: "receipt.disclosure.footer", label: "Receipt footer text", kind: "text" },
    { id: "receipt.reference", label: "Reference number", kind: "content" },
    { id: "receipt.remarks", label: "Remarks", kind: "content" },
    { id: "receipt.additional", label: "Additional details", kind: "content" },
    { id: "receipt.disclosureText", label: "Receipt disclosure text", kind: "text" },
  ],
  navigation: [
    { id: "navigation.bar", label: "Bottom navigation bar", kind: "section" },
    { id: "navigation.home", label: "Home tab", kind: "content" },
    { id: "navigation.search", label: "Search tab", kind: "content" },
    { id: "navigation.scan", label: "Scan tab", kind: "content" },
    { id: "navigation.alerts", label: "Alerts tab", kind: "content" },
    { id: "navigation.history", label: "History tab", kind: "content" },
    { id: "navigation.home.icon", label: "Home icon", kind: "content" },
    { id: "navigation.home.label", label: "Home label", kind: "text" },
    { id: "navigation.search.icon", label: "Search icon", kind: "content" },
    { id: "navigation.search.label", label: "Search label", kind: "text" },
    { id: "navigation.scan.icon", label: "Scan icon", kind: "content" },
    { id: "navigation.scan.label", label: "Scan label", kind: "text" },
    { id: "navigation.alerts.icon", label: "Alerts icon", kind: "content" },
    { id: "navigation.alerts.label", label: "Alerts label", kind: "text" },
    { id: "navigation.history.icon", label: "History icon", kind: "content" },
    { id: "navigation.history.label", label: "History label", kind: "text" },
  ],
};

export const DEFAULT_PHONE_PE_EDITOR: PhonePeEditorConfig = {
  version: 1,
  elements: { home: {}, history: {}, details: {}, success: {}, receipt: {}, navigation: {} },
  overrides: {},
};

const clamp = (value: unknown, min: number, max: number): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined;
const cleanColor = (value: unknown): string | undefined =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : undefined;
const PHONE_PE_EDITOR_FONT_KEYS = ["roboto", "manrope", "jakarta", "system"] as const;

function normalizeElement(value: unknown): PhonePeEditorElement {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const output: PhonePeEditorElement = {};
  if (typeof input.label === "string") output.label = input.label.slice(0, 72);
  if (typeof input.content === "string") output.content = input.content.slice(0, 220);
  for (const key of ["x", "y"] as const) {
    const number = clamp(input[key], -2000, 2000);
    if (number !== undefined) output[key] = number;
  }
  if (input.xUnit === "px" || input.xUnit === "%") output.xUnit = input.xUnit;
  if (input.yUnit === "px" || input.yUnit === "%") output.yUnit = input.yUnit;
  const width = clamp(input.width, 1, 2000);
  if (width !== undefined) output.width = width;
  if (input.widthUnit === "auto" || input.widthUnit === "px" || input.widthUnit === "%") output.widthUnit = input.widthUnit;
  if (input.heightUnit === "px" || input.heightUnit === "%") output.heightUnit = input.heightUnit;
  for (const key of ["height", "margin", "padding", "borderRadius"] as const) {
    const number = clamp(input[key], 0, key === "height" ? 2400 : 160);
    if (number !== undefined) output[key] = number;
  }
  if (input.align === "start" || input.align === "center" || input.align === "end" || input.align === "stretch") output.align = input.align;
  if (input.verticalAlign === "start" || input.verticalAlign === "center" || input.verticalAlign === "end") output.verticalAlign = input.verticalAlign;
  const rotation = clamp(input.rotation, -180, 180);
  if (rotation !== undefined) output.rotation = rotation;
  const zIndex = clamp(input.zIndex, -50, 50);
  if (zIndex !== undefined) output.zIndex = zIndex;
  if (typeof input.groupId === "string") output.groupId = input.groupId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
  if (typeof input.visible === "boolean") output.visible = input.visible;
  if (typeof input.locked === "boolean") output.locked = input.locked;
  const duplicateCount = clamp(input.duplicateCount, 0, 5);
  if (duplicateCount !== undefined) output.duplicateCount = Math.floor(duplicateCount);
  const fontSize = clamp(input.fontSize, 10, 64);
  if (fontSize !== undefined) output.fontSize = fontSize;
  const fontWeight = clamp(input.fontWeight, 300, 900);
  if (fontWeight !== undefined) output.fontWeight = Math.round(fontWeight / 100) * 100;
  if (typeof input.fontFamily === "string" && PHONE_PE_EDITOR_FONT_KEYS.some((key) => key === input.fontFamily)) {
    output.fontFamily = input.fontFamily;
  }
  if (typeof input.italic === "boolean") output.italic = input.italic;
  const maxWidth = clamp(input.maxWidth, 0, 100);
  if (maxWidth !== undefined) output.maxWidth = maxWidth;
  if (input.textWrap === "wrap" || input.textWrap === "nowrap") output.textWrap = input.textWrap;
  const letterSpacing = clamp(input.letterSpacing, -2, 20);
  if (letterSpacing !== undefined) output.letterSpacing = letterSpacing;
  const lineHeight = clamp(input.lineHeight, 0.7, 3);
  if (lineHeight !== undefined) output.lineHeight = lineHeight;
  if (input.textTransform === "none" || input.textTransform === "uppercase" || input.textTransform === "lowercase" || input.textTransform === "capitalize") output.textTransform = input.textTransform;
  if (input.textDecoration === "none" || input.textDecoration === "underline" || input.textDecoration === "line-through") output.textDecoration = input.textDecoration;
  if (input.imageFit === "contain" || input.imageFit === "cover" || input.imageFit === "fill") output.imageFit = input.imageFit;
  output.color = cleanColor(input.color);
  output.backgroundColor = cleanColor(input.backgroundColor);
  output.borderColor = cleanColor(input.borderColor);
  if (input.shadow === "none" || input.shadow === "sm" || input.shadow === "md" || input.shadow === "lg") output.shadow = input.shadow;
  return output;
}

function normalizeScreenMap(value: unknown): Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>> {
  const input = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const screens = {} as Record<PhonePeEditorScreen, Record<string, PhonePeEditorElement>>;
  for (const screen of PHONE_PE_EDITOR_SCREENS) {
    const raw = input[screen] && typeof input[screen] === "object" ? input[screen] as Record<string, unknown> : {};
    screens[screen] = Object.fromEntries(Object.entries(raw)
      .filter(([id]) => /^[a-z0-9.-]{1,64}$/i.test(id))
      .slice(0, 100)
      .map(([id, element]) => {
        const normalized = normalizeElement(element);
        return [id, isRequiredPhonePeDisclosure(id) ? { ...normalized, visible: true, locked: true } : normalized];
      }));
  }
  return screens;
}

export function normalizePhonePeEditor(value?: unknown): PhonePeEditorConfig {
  const input = value && typeof value === "object" ? value as Partial<PhonePeEditorConfig> : {};
  const overrides: PhonePeEditorConfig["overrides"] = {};
  for (const viewport of PHONE_PE_EDITOR_VIEWPORTS) {
    const screenData = input.overrides?.[viewport];
    if (screenData) overrides[viewport] = normalizeScreenMap(screenData);
  }
  return { version: 1, elements: normalizeScreenMap(input.elements), overrides };
}

export function resolvePhonePeEditorElement(
  config: PhonePeEditorConfig,
  screen: PhonePeEditorScreen,
  id: string,
  viewport?: PhonePeEditorViewport,
): PhonePeEditorElement {
  const base = config.elements[screen]?.[id] ?? {};
  const override = viewport ? config.overrides[viewport]?.[screen]?.[id] : undefined;
  return { ...base, ...override };
}

export function setPhonePeEditorElement(
  config: PhonePeEditorConfig,
  screen: PhonePeEditorScreen,
  id: string,
  patch: Partial<PhonePeEditorElement>,
  viewport?: PhonePeEditorViewport,
): PhonePeEditorConfig {
  const registered = PHONE_PE_EDITOR_LAYERS[screen].some((layer) => layer.id === id);
  const dynamicAction = screen === "home" && /^home\.action\.[a-z0-9.-]{1,48}\.(icon|label)$/i.test(id);
  const duplicate = /^(home|history|details|success|receipt|navigation)\.[a-z0-9.-]+--copy-[1-5]$/i.test(id);
  if ((!registered && !dynamicAction && !duplicate) || isRequiredPhonePeDisclosure(id)) return config;
  const normalizedPatch = normalizeElement({ ...resolvePhonePeEditorElement(config, screen, id, viewport), ...patch });
  if (viewport) {
    const current = config.overrides[viewport] ?? {};
    const screenMap = current[screen] ?? {};
    return { ...config, overrides: { ...config.overrides, [viewport]: { ...current, [screen]: { ...screenMap, [id]: normalizedPatch } } } };
  }
  return { ...config, elements: { ...config.elements, [screen]: { ...config.elements[screen], [id]: normalizedPatch } } };
}

export function removePhonePeEditorElement(
  config: PhonePeEditorConfig,
  screen: PhonePeEditorScreen,
  id: string,
  viewport?: PhonePeEditorViewport,
): PhonePeEditorConfig {
  const target = viewport ? config.overrides[viewport]?.[screen] : config.elements[screen];
  if (!target || !(id in target)) return config;
  const nextMap = { ...target };
  delete nextMap[id];
  if (viewport) {
    const viewportMap = config.overrides[viewport] ?? {};
    return { ...config, overrides: { ...config.overrides, [viewport]: { ...viewportMap, [screen]: nextMap } } };
  }
  return { ...config, elements: { ...config.elements, [screen]: nextMap } };
}