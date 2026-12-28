import { formatINR, listBanks, type BankRow, type Transaction } from "@/lib/upi-store";
import { rupeesInWords } from "@/lib/amount-in-words";
import { getBankByName, getBank, type Bank } from "@/lib/banks";
import { getInitials } from "@/lib/initials";
import { getSettings, FONTS } from "@/lib/app-settings";
import { getPaytmScreenLayers, normalizePaytmConfig, type PaytmLayerBinding } from "@/lib/paytm-config";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { statusUi } from "@/lib/txn-status";
import { maskPhonePeAccount } from "@/lib/pure-phone-history";
import { fontFamily as trxnFontFamily, type FailedPresetKey, type TrxnIntStyle } from "@/lib/trxn-int";
import { resolveTransactionInterface } from "@/lib/transaction-interface";
import { paymentMethodLabel } from "@/lib/upi-recipient";

import bannerCashback from "@/assets/receipt-banners/cashback.png";
import bannerCreditCard from "@/assets/receipt-banners/credit-card.png";
import bannerInsurance from "@/assets/receipt-banners/insurance.png";
import bannerLoan from "@/assets/receipt-banners/loan.png";
import bannerTravel from "@/assets/receipt-banners/travel.png";

const BANNERS = [
  { img: bannerCashback,   headline: "Get up to 5% Cashback",       desc: "On UPI payments to merchants this month.",     cta: "Explore Offers", disclaimer: "*T&C apply." },
  { img: bannerCreditCard, headline: "Rewards on Every Swipe",       desc: "Apply for a co-branded credit card in 60 sec.", cta: "Apply Now",       disclaimer: "*Subject to eligibility." },
  { img: bannerInsurance,  headline: "Health Cover from ₹9/day",     desc: "Protect your family with instant policies.",    cta: "Get Insured",     disclaimer: "*IRDAI approved partners." },
  { img: bannerLoan,       headline: "Instant Personal Loan",        desc: "Up to ₹5 Lakh, disbursed in minutes.",          cta: "Check Eligibility", disclaimer: "*Interest starts 10.99% p.a." },
  { img: bannerTravel,     headline: "Flat 12% Off on Flights",      desc: "Book domestic tickets with UPI Pay.",           cta: "Book Now",        disclaimer: "*Min. txn ₹3,000." },
];

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Render a payment receipt as a high-resolution PNG.
 * Backing store is 2× (2160×3300) so text stays crisp after WhatsApp compression.
 * Layout logic still uses the logical 1080×1650 grid.
 */
export async function renderReceiptImage(txn: Transaction, settings: ReturnType<typeof getSettings> = getSettings()): Promise<Blob> {
  const s = settings;
  if (isPaytmGloballyActive(s)) return renderPaytmReceiptImage(txn, s);
  const transactionTarget = resolveTransactionInterface(s.transactionInterface, s.trxnInt.active);
  const phonePe = isPhonePeGloballyActive(s) || (s.trxnInt.enabled && transactionTarget.kind === "phone-pe");
  if (s.trxnInt.enabled && txn.status !== "success" && !isPhonePeGloballyActive(s)) {
    return renderTrxnIntFailureReceiptImage(txn, s, s.trxnInt.activeFailed);
  }
  if (s.trxnInt.enabled && transactionTarget.kind === "trxn-int" && !isPhonePeGloballyActive(s)) {
    return renderTrxnIntReceiptImage(txn, s, transactionTarget.presetKey);
  }
  const naaavii = s.trxnInt.enabled && transactionTarget.kind === "naaavii" && !transactionTarget.purePhoneStyle;
  const purePhone = s.trxnInt.enabled && transactionTarget.kind === "naaavii" && transactionTarget.purePhoneStyle;
  const SCALE = phonePe ? s.phonePeConfig.receipt.shareScale : 2;
  const W = 1080;
  const H = 1750;
  const canvas = document.createElement("canvas");
  const outputWidth = phonePe ? s.phonePeConfig.receipt.width : W;
  const outputHeight = phonePe ? s.phonePeConfig.receipt.height : H;
  canvas.width = outputWidth * SCALE;
  canvas.height = outputHeight * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE * (outputWidth / W), SCALE * (outputHeight / H));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const fontFamily = phonePe
    ? FONTS[s.phonePeConfig.typography.fontKey]?.family ?? FONTS.roboto.family
    : purePhone
      ? FONTS[s.purePhoneStyleConfig.fontKey]?.family ?? FONTS.roboto.family
      : naaavii
        ? FONTS[s.naaaviiConfig.fontKey]?.family ?? FONTS.manrope.family
      : FONTS.jakarta.family;
  const font = (weight: number, size: number) =>
    `${weight} ${Math.round(size * (phonePe ? s.phonePeConfig.receipt.fontSizeScale : s.receiptFontScale || 1))}px ${fontFamily}, system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;

  // Palette — configurable via admin
  const txnStatus = statusUi(txn.status);
  const OUTER = phonePe ? txn.status === "success" ? s.phonePeConfig.receipt.headerColor : txn.status === "failed" ? s.phonePeConfig.colors.error : s.phonePeConfig.colors.primary : purePhone ? txnStatus.color : s.receiptBg || "#1f6e57";
  const ACCENT = phonePe ? txn.status === "success" ? s.phonePeConfig.receipt.successIconColor : s.phonePeConfig.colors.error : purePhone ? txnStatus.color : s.receiptAccent || OUTER;

  // Outer background
  ctx.fillStyle = OUTER;
  ctx.fillRect(0, 0, W, H);

  // White card
  const cardX = 54, cardY = 84, cardW = W - 108, cardH = H - 168, r = 42;
  roundRect(ctx, cardX, cardY, cardW, cardH, r);
  ctx.fillStyle = phonePe ? s.phonePeConfig.receipt.backgroundColor : "#ffffff";
  ctx.fill();

  // Status icon; only successful records receive a checkmark.
  const checkCx = W / 2;
  const checkCy = cardY + 120;
  if (!phonePe || s.phonePeConfig.receipt.showSuccessIcon) {
    ctx.fillStyle = ACCENT;
    ctx.beginPath();
    ctx.arc(checkCx, checkCy, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (txn.status === "success") {
      ctx.beginPath();
      ctx.moveTo(checkCx - 22, checkCy + 2);
      ctx.lineTo(checkCx - 4, checkCy + 20);
      ctx.lineTo(checkCx + 26, checkCy - 14);
      ctx.stroke();
    } else {
      ctx.font = font(700, 52);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(txn.status === "failed" ? "×" : "…", checkCx, checkCy);
      ctx.textBaseline = "alphabetic";
    }
  }

  ctx.fillStyle = ACCENT;
  ctx.font = font(700, 44);
  ctx.textAlign = "center";
  ctx.fillText(
    phonePe || purePhone
      ? txn.status === "success" ? "Payment Successful" : txnStatus.title
      : s.successMessage || "Payment Successful",
    W / 2,
    cardY + 230,
  );

  // Receiver name
  ctx.fillStyle = "#0f172a";
  ctx.font = font(700, 34);
  ctx.fillText(txn.beneficiaryName.toUpperCase(), W / 2, cardY + 286);

  // Amount
  ctx.fillStyle = ACCENT;
  ctx.font = font(800, 84);
  ctx.fillText(`₹${txn.amount.toFixed(2)}`, W / 2, cardY + 402);

  // Time pill
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
  const pillText = `Test transaction  |  ${time}, ${date}`;
  ctx.font = font(500, 22);
  const pw = ctx.measureText(pillText).width + 56;
  const px = (W - pw) / 2;
  const py = cardY + 442;
  const ph = 50;
  roundRect(ctx, px, py, pw, ph, 25);
  ctx.fillStyle = "#e6f3ec";
  ctx.fill();
  ctx.fillStyle = ACCENT;
  ctx.textBaseline = "middle";
  ctx.fillText(pillText, W / 2, py + ph / 2);
  ctx.textBaseline = "alphabetic";

  if (naaavii || purePhone || phonePe) {
    const demoText = "SIMULATED DEMO · NO ACTUAL BANK TRANSFER";
    ctx.font = font(700, 16);
    const demoWidth = ctx.measureText(demoText).width + 28;
    roundRect(ctx, (W - demoWidth) / 2, cardY + 493, demoWidth, 28, 14);
    ctx.fillStyle = "#e6f3ec";
    ctx.fill();
    ctx.fillStyle = ACCENT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(demoText, W / 2, cardY + 507);
    ctx.textBaseline = "alphabetic";
  }

  // ── From / To side-by-side stacked blocks ─────────────────────────────
  const bankRecords = listBanks();
  const fromBank = bankRecords.find((bank) => bank.id === txn.fromBankId)
    ?? (txn.fromBankId ? getBank(txn.fromBankId) : undefined)
    ?? bankRecords.find((bank) => bank.name === txn.fromBankName)
    ?? getBankByName(txn.fromBankName);
  const toBank = bankRecords.find((bank) => bank.id === txn.bankId)
    ?? getBank(txn.bankId)
    ?? bankRecords.find((bank) => bank.name === txn.bankName)
    ?? getBankByName(txn.bankName);
  const fromBankName = fromBank?.name ?? txn.fromBankName ?? "";
  const toBankName = toBank?.name ?? txn.bankName ?? "";
  const fromMasked = phonePe ? maskPhonePeAccount(txn.fromAccountMasked) : (txn.fromAccountMasked ?? "");
  const toMasked = phonePe ? (txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : (txn.upiId ? `UPI ID: ${txn.upiId}` : "")) : (txn.accountNumber ? `XXXX${txn.accountNumber.slice(-4)}` : (txn.upiId ? `UPI ID: ${txn.upiId}` : ""));

  const [fromLogo, toLogo] = await Promise.all([
    fromBank?.logoUrl ? loadImage(fromBank.logoUrl) : Promise.resolve(null),
    toBank?.logoUrl ? loadImage(toBank.logoUrl) : Promise.resolve(null),
  ]);

  const blockY = cardY + 530;
  const blockH = 220;
  const colGap = 30;
  const colW = (cardW - 80 - colGap) / 2;
  const leftColX = cardX + 40;
  const rightColX = leftColX + colW + colGap;

  const showSource = !phonePe || s.phonePeConfig.receipt.showSource;
  const showRecipient = !phonePe || s.phonePeConfig.receipt.showRecipient;
  const showTransaction = !phonePe || s.phonePeConfig.receipt.showTransaction;
  const showBankLogos = !phonePe || s.phonePeConfig.receipt.showLogo;
  if (showSource) drawBankBlock(ctx, "FROM", fromBankName, fromMasked, fromBank, showBankLogos ? fromLogo : null, leftColX, blockY, colW, blockH, font);
  if (showRecipient) drawBankBlock(ctx, "TO", toBankName, toMasked, toBank, showBankLogos ? toLogo : null, rightColX, blockY, colW, blockH, font);

  // Divider
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cardX + 40, blockY + blockH + 24);
  ctx.lineTo(cardX + cardW - 40, blockY + blockH + 24);
  ctx.stroke();

  // Detail rows
  let y = blockY + blockH + 74;
  const rowGap = 62;
  const leftX = cardX + 60;
  const rightX = cardX + cardW - 60;
  const rows: Array<[string, string]> = [
    ...(showTransaction ? [["Amount in Words", rupeesInWords(txn.amount)] as [string, string]] : []),
    ...(phonePe && s.phonePeConfig.receipt.showBankingInfo && txn.accountNumber ? [[s.phonePeConfig.receipt.labels.bankingName, txn.beneficiaryName] as [string, string], [s.phonePeConfig.receipt.labels.bankAccount, maskPhonePeAccount(txn.accountNumber)] as [string, string], [s.phonePeConfig.receipt.labels.verification, "Demo only · not bank verified"] as [string, string]] : []),
    ...(showTransaction ? [[phonePe && s.phonePeConfig.receipt.labels.transactionId === "Demo Transaction ID" ? "Application transaction reference" : phonePe ? s.phonePeConfig.receipt.labels.transactionId : "Transaction ID", txn.txnId] as [string, string]] : []),
    ...(showTransaction && txn.utr.trim() ? [[phonePe ? s.phonePeConfig.receipt.labels.reference : "Simulated Reference", txn.utr] as [string, string]] : []),
    ...(phonePe && s.phonePeConfig.receipt.showDateTime ? [[s.phonePeConfig.receipt.labels.dateTime, `${date} · ${time}`] as [string, string]] : []),
    ...(phonePe && s.phonePeConfig.receipt.showPaymentMethod ? [[s.phonePeConfig.receipt.labels.paymentMethod, `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated`] as [string, string]] : []),
    ...(phonePe && s.phonePeConfig.receipt.showStatus ? [[s.phonePeConfig.receipt.labels.status, `${txnStatus.title} · simulated`] as [string, string]] : []),
  ];
  for (const [label, val] of rows) {
    ctx.fillStyle = "#64748b";
    ctx.font = font(500, 24);
    ctx.textAlign = "left";
    ctx.fillText(label, leftX, y);
    ctx.fillStyle = "#0f172a";
    ctx.font = font(600, 24);
    ctx.textAlign = "right";
    // Wrap long amount-in-words to two lines if needed
    const maxW = cardW - 120 - ctx.measureText(label).width - 24;
    const truncated = ellipsize(ctx, val, maxW);
    ctx.fillText(truncated, rightX, y);
    y += rowGap;
  }

  // ── Random promotional banner ─────────────────────────────────────────
  if (phonePe && s.phonePeConfig.receipt.showPromo) {
    const promo = s.phonePeConfig.promos.find((item) => item.enabled && item.mediaType === "image" && item.mediaUrl);
    const promoImage = promo ? await loadImage(promo.mediaUrl) : null;
    if (promoImage) {
      const bx = cardX + 40, bw = cardW - 80, bh = 170, by = cardY + cardH - bh - 80;
      const scale = Math.min(bw / promoImage.width, bh / promoImage.height);
      const dw = promoImage.width * scale, dh = promoImage.height * scale;
      ctx.drawImage(promoImage, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh);
    }
  }

  if (!phonePe && !purePhone && !naaavii && s.bannerVisible !== false) {
    const bn = BANNERS[Math.floor(Math.random() * BANNERS.length)];
    const bannerImg = await loadImage(bn.img);
    const bx = cardX + 40;
    const bw = cardW - 80;
    const bh = 220;
    const by = cardY + cardH - bh - 90;

    // Card bg
    roundRect(ctx, bx, by, bw, bh, 24);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();

    // Left image thumbnail
    if (bannerImg) {
      const tw = 180, th = bh - 32;
      const tx = bx + 16, ty = by + 16;
      ctx.save();
      roundRect(ctx, tx, ty, tw, th, 16);
      ctx.clip();
      const scale = Math.max(tw / bannerImg.width, th / bannerImg.height);
      const dw = bannerImg.width * scale;
      const dh = bannerImg.height * scale;
      ctx.drawImage(bannerImg, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh);
      ctx.restore();
    }

    // Right text
    const textX = bx + 220;
    const textW = bw - 240;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#0f172a";
    ctx.font = font(700, 26);
    ctx.fillText(ellipsize(ctx, bn.headline, textW), textX, by + 44);
    ctx.fillStyle = "#475569";
    ctx.font = font(500, 20);
    wrapText(ctx, bn.desc, textX, by + 78, textW, 26, 2);

    // CTA button
    ctx.font = font(700, 20);
    const btnLabel = bn.cta;
    const btnW = ctx.measureText(btnLabel).width + 32;
    const btnH = 40;
    const btnX = textX;
    const btnY = by + bh - 74;
    roundRect(ctx, btnX, btnY, btnW, btnH, 20);
    ctx.fillStyle = ACCENT;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.fillText(btnLabel, btnX + btnW / 2, btnY + btnH / 2);
    ctx.textBaseline = "alphabetic";

    // Disclaimer
    ctx.fillStyle = "#94a3b8";
    ctx.font = font(400, 14);
    ctx.textAlign = "left";
    ctx.fillText(bn.disclaimer, textX, by + bh - 16);
  }

  // Footer
  ctx.fillStyle = "#94a3b8";
  ctx.font = font(500, 20);
  ctx.textAlign = "center";
  const brand = s.appName || "Application";
  const customPhonePeFooter = phonePe ? s.phonePeConfig.receipt.footer.trim() : "";
  const footer = `${brand}  •  SIMULATED TRANSACTION RECEIPT · NOT BANK CONFIRMED${customPhonePeFooter ? `  •  ${customPhonePeFooter}` : ""}`;
  ctx.fillText(footer, W / 2, cardY + cardH - 30);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob fail"))), "image/png", 1);
  });
}

async function renderPaytmReceiptImage(txn: Transaction, settings: ReturnType<typeof getSettings>): Promise<Blob> {
  const config = normalizePaytmConfig(settings.paytmConfig);
  const width = 1080;
  const height = 1750;
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not prepare the simulated receipt.");
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = config.colors.background;
  ctx.fillRect(0, 0, width, height);

  const fontFamily = FONTS[config.typography.fontKey]?.family ?? FONTS.jakarta.family;
  const logo = config.branding.logoUrl || settings.appLogoUrl;
  const logoImage = logo ? await loadImage(logo) : null;
  const date = new Date(txn.createdAt);
  const maskedAccount = txn.accountNumber
    ? `•••• ${txn.accountNumber.slice(-4)}`
    : txn.upiId
      ? `${txn.upiId.slice(0, 2)}••••••${txn.upiId.includes("@") ? `@${txn.upiId.split("@").at(-1) ?? ""}` : ""}`
      : "—";
  const status = txn.status === "success" ? "Successful · simulated"
    : txn.status === "pending" || txn.status === "processing" ? "Pending · simulated"
      : txn.status === "incomplete" ? "Incomplete · simulated" : "Failed · simulated";
  const bindingValue = (binding: PaytmLayerBinding | undefined, fallback: string) => {
    switch (binding) {
      case "appName": return config.branding.displayName || settings.appName;
      case "amount": return formatINR(txn.amount);
      case "recipient": return txn.beneficiaryName || "—";
      case "bank": return txn.bankName || "—";
      case "account": return maskedAccount;
      case "senderBank": return txn.fromBankName || "Not recorded";
      case "senderAccount": return txn.fromAccountMasked || "Not recorded";
      case "remarks": return txn.note?.trim() || "No remark recorded";
      case "reference": return txn.utr || "—";
      case "transactionId": return txn.txnId || "—";
      case "dateTime": return date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
      case "status": return status;
      case "paymentMethod": return `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated`;
      case "balance": return "—";
      default: return fallback;
    }
  };
  const glyphs: Record<string, string> = {
    CircleCheck: "✓", CircleX: "×", CircleAlert: "!", TriangleAlert: "!", Clock3: "◷", Clock: "◷",
    QrCode: "▦", House: "⌂", Search: "⌕", Bell: "•", Send: "↗", Landmark: "▤", Wallet: "▣",
    ReceiptText: "▤", ArrowRight: "→", ArrowLeft: "←", ShieldCheck: "✓", RefreshCw: "↻", CircleHelp: "?",
  };

  for (const layer of [...getPaytmScreenLayers(config, "receipt")].sort((a, b) => a.zIndex - b.zIndex)) {
    if (!layer.visible) continue;
    const x = width * layer.x / 100;
    const y = height * layer.y / 100;
    const boxWidth = width * layer.width / 100;
    const boxHeight = height * layer.height / 100;
    ctx.save();
    ctx.translate(x + boxWidth / 2, y + boxHeight / 2);
    ctx.rotate(layer.rotation * Math.PI / 180);
    const localX = -boxWidth / 2;
    const localY = -boxHeight / 2;
    const isButton = layer.kind === "button";
    const isField = layer.kind === "field";
    const isCard = layer.kind === "card" || isButton || isField;
    if (isCard) {
      const shadowBlur = layer.shadow === "strong" ? 22 : layer.shadow === "medium" ? 12 : layer.shadow === "soft" ? 6 : 0;
      ctx.shadowColor = shadowBlur ? "rgba(15,35,60,0.2)" : "transparent";
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetY = shadowBlur ? shadowBlur / 3 : 0;
      roundRect(ctx, localX, localY, boxWidth, boxHeight, Math.min(boxHeight / 3, layer.borderRadius * 2));
      ctx.fillStyle = isButton ? config.colors.accent : layer.backgroundColor === "transparent" ? config.colors.card : layer.backgroundColor;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      if (layer.borderColor !== "transparent") {
        ctx.strokeStyle = layer.borderColor;
        ctx.lineWidth = layer.borderWidth * 2;
        ctx.stroke();
      }
    }
    if (layer.kind === "image" && logoImage) {
      const contain = Math.min((boxWidth - 12) / logoImage.width, (boxHeight - 12) / logoImage.height);
      const imageWidth = logoImage.width * contain;
      const imageHeight = logoImage.height * contain;
      ctx.drawImage(logoImage, localX + (boxWidth - imageWidth) / 2, localY + (boxHeight - imageHeight) / 2, imageWidth, imageHeight);
      ctx.restore();
      continue;
    }
    const text = layer.kind === "icon" ? glyphs[layer.iconName] ?? "•" : bindingValue(layer.binding, layer.content);
    if (!text) {
      ctx.restore();
      continue;
    }
    ctx.fillStyle = isButton ? "#ffffff" : layer.color;
    ctx.font = `${layer.fontWeight} ${Math.round(layer.fontSize * 2.7)}px ${layer.fontKey ? FONTS[layer.fontKey]?.family ?? fontFamily : fontFamily}, sans-serif`;
    ctx.textAlign = layer.align;
    ctx.textBaseline = "middle";
    const textX = layer.align === "left" ? localX + layer.padding * 2 : layer.align === "right" ? localX + boxWidth - layer.padding * 2 : 0;
    const maxWidth = Math.max(12, boxWidth - layer.padding * 4);
    wrapText(ctx, ellipsize(ctx, text, maxWidth), textX, 0, maxWidth, Math.max(24, layer.fontSize * 3), 2);
    ctx.restore();
  }

  ctx.fillStyle = config.colors.error;
  ctx.font = `700 20px ${fontFamily}, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("TEST / SIMULATED RECEIPT · NOT BANK CONFIRMED", width / 2, height - 24);
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the simulated receipt."))), "image/png", 1);
  });
}

async function renderTrxnIntReceiptImage(
  txn: Transaction,
  settings: ReturnType<typeof getSettings>,
  presetKey: keyof typeof settings.trxnInt.presets,
): Promise<Blob> {
  const preset = settings.trxnInt.presets[presetKey];
  const { style, visibility } = preset;
  const width = 1080;
  const height = 1750;
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the receipt image.");
  context.scale(2, 2);
  context.imageSmoothingEnabled = true;

  const font = (weight: number, size: number, family = trxnFontFamily(style.titleFont)) =>
    `${weight} ${size}px ${family}, system-ui, sans-serif`;
  const cardX = 54;
  const cardY = 58;
  const cardWidth = width - 108;
  const cardHeight = height - 116;
  context.fillStyle = style.bg;
  context.fillRect(0, 0, width, height);
  roundRect(context, cardX, cardY, cardWidth, cardHeight, Math.min(style.radius * 2, 48));
  context.fillStyle = style.cardBg;
  context.fill();

  const status = statusUi(txn.status);
  const centerX = width / 2;
  const statusColor = txn.status === "success" ? style.accent : status.color;
  if (visibility.status) {
    context.beginPath();
    context.arc(centerX, cardY + 120, 48, 0, Math.PI * 2);
    context.fillStyle = statusColor;
    context.fill();
    context.fillStyle = style.cardBg;
    context.font = font(700, 42);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(txn.status === "success" ? "✓" : txn.status === "failed" ? "×" : "…", centerX, cardY + 120);
    context.textBaseline = "alphabetic";
    context.fillStyle = style.textColor;
    context.font = font(700, style.titleSize + 10);
    context.fillText(status.title, centerX, cardY + 215);
  }

  let cursorY = cardY + 290;
  if (visibility.receiverName) {
    context.fillStyle = style.mutedColor;
    context.font = font(500, style.bodySize + 8);
    context.fillText(txn.type === "received" ? "PAYMENT FROM" : "PAID TO", centerX, cursorY);
    cursorY += 54;
    context.fillStyle = style.textColor;
    context.font = font(700, style.titleSize + 10);
    context.fillText(ellipsize(context, txn.beneficiaryName, cardWidth - 100), centerX, cursorY);
    cursorY += 58;
  }
  if (visibility.amount) {
    context.fillStyle = style.accent;
    context.font = font(800, style.amountSize + 24, trxnFontFamily(style.amountFont));
    context.fillText(`${txn.type === "received" ? "+" : "−"} ₹${txn.amount.toFixed(2)}`, centerX, cursorY);
    cursorY += 60;
  }

  const bankRecords = listBanks();
  const fromBank = bankRecords.find((bank) => bank.id === txn.fromBankId)
    ?? (txn.fromBankId ? getBank(txn.fromBankId) : undefined)
    ?? bankRecords.find((bank) => bank.name === txn.fromBankName)
    ?? getBankByName(txn.fromBankName);
  const toBank = bankRecords.find((bank) => bank.id === txn.bankId)
    ?? getBank(txn.bankId)
    ?? bankRecords.find((bank) => bank.name === txn.bankName)
    ?? getBankByName(txn.bankName);
  const [fromLogo, toLogo] = await Promise.all([
    fromBank?.logoUrl ? loadImage(fromBank.logoUrl) : Promise.resolve(null),
    toBank?.logoUrl ? loadImage(toBank.logoUrl) : Promise.resolve(null),
  ]);
  const columnsY = Math.max(cursorY + 24, cardY + 500);
  const columnGap = 24;
  const columnWidth = (cardWidth - 100 - columnGap) / 2;
  if (visibility.senderBank || visibility.senderAccount) {
    drawTrxnBankBlock(context, "DEBITED FROM", txn.fromBankName || fromBank?.name || "Bank", txn.fromAccountMasked || "Account", fromLogo, cardX + 40, columnsY, columnWidth, style, font);
  }
  if (visibility.receiverBank || visibility.receiverAccount) {
    drawTrxnBankBlock(context, "TRANSFER TO", txn.bankName || toBank?.name || "UPI", txn.accountNumber ? `XXXX${txn.accountNumber.slice(-4)}` : txn.upiId || "UPI", toLogo, cardX + 60 + columnWidth + columnGap, columnsY, columnWidth, style, font);
  }

  context.strokeStyle = `${style.mutedColor}55`;
  context.beginPath();
  context.moveTo(cardX + 48, columnsY + 250);
  context.lineTo(cardX + cardWidth - 48, columnsY + 250);
  context.stroke();
  const date = new Date(txn.createdAt);
  const rows: Array<[string, string]> = [
    ...(visibility.date ? [["Date", date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })] as [string, string]] : []),
    ...(visibility.time ? [["Time", date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })] as [string, string]] : []),
    ...(visibility.status ? [["Status", `${status.title} · Simulated`] as [string, string]] : []),
    ...(visibility.paymentMode ? [["Payment method", `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated`] as [string, string]] : []),
    ...(visibility.bankingName ? [["Transaction ID", txn.txnId] as [string, string]] : []),
    ...(visibility.utr ? [["Reference / UTR", txn.utr] as [string, string]] : []),
    ...(visibility.remarks && txn.note ? [["Remarks", txn.note] as [string, string]] : []),
  ];
  let rowY = columnsY + 310;
  for (const [label, value] of rows) {
    if (rowY > cardY + cardHeight - 100) break;
    context.textAlign = "left";
    context.fillStyle = style.mutedColor;
    context.font = font(500, style.bodySize + 5);
    context.fillText(label, cardX + 54, rowY);
    context.textAlign = "right";
    context.fillStyle = style.textColor;
    context.font = font(600, style.bodySize + 5);
    context.fillText(ellipsize(context, value, cardWidth - 108), cardX + cardWidth - 54, rowY);
    rowY += 60;
  }
  context.textAlign = "center";
  context.fillStyle = style.mutedColor;
  context.font = font(600, style.bodySize);
  const footer = [visibility.poweredBy ? style.poweredByText || settings.receiptPoweredBy : "", visibility.footer ? style.footerText || settings.receiptFooter : ""]
    .filter(Boolean).join(" · ");
  context.fillText(ellipsize(context, `${footer} · Simulated receipt · Not bank confirmed`, cardWidth - 80), centerX, cardY + cardHeight - 38);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not export the receipt image."))), "image/png", 1);
  });
}

async function renderTrxnIntFailureReceiptImage(
  txn: Transaction,
  settings: ReturnType<typeof getSettings>,
  presetKey: FailedPresetKey,
): Promise<Blob> {
  const preset = settings.trxnInt.failedPresets[presetKey];
  const { style, visibility, positions, layout } = preset;
  const width = 1080;
  const height = 1750;
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare the failure receipt image.");
  context.scale(2, 2);

  const cardX = 48;
  const cardY = 48;
  const cardWidth = width - 96;
  const cardHeight = height - 96;
  const cardBottom = cardY + cardHeight;
  context.fillStyle = style.bg;
  context.fillRect(0, 0, width, height);
  roundRect(context, cardX, cardY, cardWidth, cardHeight, Math.min(style.radius * 2, 48));
  context.fillStyle = style.cardBg;
  context.fill();

  const status = statusUi(txn.status);
  const isFailed = txn.status === "failed";
  const statusColor = isFailed ? "#b42318" : "#b7791f";
  const statusTitle = isFailed ? "Payment Failed" : txn.status === "incomplete" ? "Incomplete Transaction" : status.title;
  const message = isFailed
    ? "Payment failed."
    : txn.status === "incomplete"
      ? "Transaction not completed."
      : status.message;
  const dt = new Date(txn.createdAt);
  const font = (weight: number, size: number, family = trxnFontFamily(style.titleFont)) =>
    `${weight} ${size}px ${family}, system-ui, sans-serif`;
  const position = (key: keyof typeof positions) => ({ x: positions[key].x * 3, y: positions[key].y * 3 });
  const fillText = (text: string, x: number, y: number, maxWidth = cardWidth - 100) => {
    context.fillText(ellipsize(context, text, maxWidth), x, y);
  };
  const statusOffset = position("status");
  const centerX = width / 2 + statusOffset.x;
  const iconGlyph = isFailed
    ? style.failedIcon === "alert-triangle" ? "!" : style.failedIcon === "ban" ? "⊘" : "×"
    : txn.status === "processing" ? "…" : "!";

  if (layout === "bank-response" || layout === "receipt") {
    context.fillStyle = style.headerBg;
    roundRect(context, cardX, cardY, cardWidth, 310, Math.min(style.radius * 2, 48));
    context.fill();
    if (layout === "receipt") {
      context.fillStyle = style.mutedColor;
      context.textAlign = "left";
      context.font = font(700, style.bodySize + 3);
      context.fillText("TRANSACTION RECEIPT", cardX + 62, cardY + 54);
    }
  }

  context.beginPath();
  context.arc(centerX, cardY + 128 + statusOffset.y, 52, 0, Math.PI * 2);
  context.fillStyle = style.iconStyle === "solid" ? statusColor : `${statusColor}18`;
  if (style.iconStyle === "outline") {
    context.strokeStyle = statusColor;
    context.lineWidth = 4;
    context.stroke();
  } else {
    context.fill();
  }
  context.fillStyle = style.iconStyle === "solid" ? style.cardBg : statusColor;
  context.font = font(800, 64);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(iconGlyph, centerX, cardY + 128 + statusOffset.y);
  context.textBaseline = "alphabetic";
  context.font = font(700, style.titleSize + 14);
  fillText(statusTitle, centerX, cardY + 230 + statusOffset.y);
  context.fillStyle = style.mutedColor;
  context.font = font(500, style.bodySize + 7);
  fillText(message, centerX, cardY + 280 + statusOffset.y);

  const amountOffset = position("amount");
  {
    context.fillStyle = style.accent;
    context.font = font(800, style.amountSize + 24, trxnFontFamily(style.amountFont));
    fillText(formatINR(txn.amount), width / 2 + amountOffset.x, cardY + 390 + amountOffset.y);
  }

  if (layout === "timeline") {
    const timelineOffset = position("details");
    const startY = cardY + 472 + timelineOffset.y;
    const labels = [
      "Transaction initiated",
      txn.status === "failed" ? "Payment failed" : txn.status === "incomplete" ? "Transaction not completed" : "Payment processing",
      txn.status === "failed" ? "Transfer not completed" : "Awaiting completion",
    ];
    context.strokeStyle = `${statusColor}66`;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cardX + 106 + timelineOffset.x, startY - 20);
    context.lineTo(cardX + 106 + timelineOffset.x, startY + 150);
    context.stroke();
    labels.forEach((label, index) => {
      const y = startY + index * 78;
      context.beginPath();
      context.arc(cardX + 106 + timelineOffset.x, y, 13, 0, Math.PI * 2);
      context.fillStyle = index === 0 ? style.accent : index === 1 ? statusColor : style.mutedColor;
      context.fill();
      context.textAlign = "left";
      context.fillStyle = style.textColor;
      context.font = font(600, style.bodySize + 8);
      fillText(label, cardX + 145 + timelineOffset.x, y + 8, cardWidth - 220);
    });
  }

  if (layout === "incomplete") {
    context.fillStyle = "#fff3d6";
    roundRect(context, cardX + 50, cardY + 440, cardWidth - 100, 74, style.radius);
    context.fill();
    context.textAlign = "center";
    context.fillStyle = "#8a5b00";
    context.font = font(600, style.bodySize + 7);
    fillText("Transaction not completed", width / 2, cardY + 486);
  }

  if (layout === "bank-response") {
    context.fillStyle = isFailed ? "#fff0ed" : "#fff3d6";
    roundRect(context, cardX + 50, cardY + 438, cardWidth - 100, 88, style.radius);
    context.fill();
    context.textAlign = "left";
    context.fillStyle = statusColor;
    context.font = font(700, style.bodySize + 3);
    context.fillText("BANK RESPONSE", cardX + 72, cardY + 472);
    context.fillStyle = style.textColor;
    context.font = font(500, style.bodySize + 1);
    fillText(txn.note || `${txn.bankName || "Bank"}: ${message}`, cardX + 72, cardY + 505, cardWidth - 144);
  }

  let rowY = layout === "timeline" ? cardY + 730 : layout === "incomplete" ? cardY + 560 : layout === "bank-response" ? cardY + 600 : cardY + 490;
  const drawRow = (label: string, value: string, group: "recipient" | "sender" | "reference" | "details" = "details") => {
    if (rowY > cardBottom - 100) return;
    const offset = position(group);
    const left = cardX + 62 + offset.x;
    const right = cardX + cardWidth - 62 + offset.x;
    const y = rowY + offset.y;
    context.textAlign = "left";
    context.fillStyle = style.mutedColor;
    context.font = font(500, style.bodySize + 5);
    context.fillText(label, left, y);
    context.textAlign = "right";
    context.fillStyle = style.textColor;
    context.font = font(600, style.bodySize + 5);
    fillText(value || "—", right, y, cardWidth - 130);
    rowY += Math.max(60, style.spacing * 3.5);
  };

  context.strokeStyle = `${style.mutedColor}55`;
  context.beginPath();
  context.moveTo(cardX + 52, rowY - 22);
  context.lineTo(cardX + cardWidth - 52, rowY - 22);
  context.stroke();
  if (visibility.recipientName) drawRow("Recipient", txn.beneficiaryName || "Recipient", "recipient");
  if (visibility.recipientBank) drawRow("Recipient bank", txn.bankName || "UPI", "recipient");
  if (visibility.recipientAccount) drawRow("Account / UPI ID", txn.accountNumber ? `XXXX${txn.accountNumber.slice(-4)}` : txn.upiId || "—", "recipient");
  if (visibility.senderBank) drawRow("Debited from", txn.fromBankName || "Bank", "sender");
  if (visibility.senderAccount) drawRow("Source account", txn.fromAccountMasked || "Account", "sender");
  if (visibility.transactionId) drawRow("Transaction ID", txn.txnId, "reference");
  if (visibility.reference && txn.utr) drawRow("UTR / Reference", txn.utr, "reference");
  if (visibility.paymentMethod) drawRow("Payment method", paymentMethodLabel(txn.paymentMethod, txn.upiId), "details");
  drawRow("Status", statusTitle, "details");
  if (visibility.dateTime) drawRow("Date and time", `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}`, "details");
  if (visibility.reason) drawRow("Failure reason", txn.note || message, "details");
  if (visibility.remarks && txn.note) drawRow("Failure remark", txn.note, "details");

  if (visibility.moreDetails && layout === "receipt") {
    context.textAlign = "left";
    context.fillStyle = style.accent;
    context.font = font(700, style.bodySize + 6);
    fillText("More Details", cardX + 62, rowY + 4);
  }
  context.textAlign = "center";
  context.fillStyle = style.mutedColor;
  context.font = font(600, style.bodySize);
  context.fillText("Simulated transaction · Not bank-confirmed", width / 2, cardBottom - 44);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not export the failure receipt image."))), "image/png", 1);
  });
}

function drawTrxnBankBlock(
  context: CanvasRenderingContext2D,
  label: string,
  bankName: string,
  maskedAccount: string,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  width: number,
  style: TrxnIntStyle,
  font: (weight: number, size: number) => string,
) {
  roundRect(context, x, y, width, 225, Math.min(style.radius, 28));
  context.fillStyle = style.bg;
  context.fill();
  context.textAlign = "center";
  context.fillStyle = style.mutedColor;
  context.font = font(700, 16);
  context.fillText(label, x + width / 2, y + 26);
  if (logo) {
    const side = 58;
    context.drawImage(logo, x + (width - side) / 2, y + 40, side, side);
  }
  context.fillStyle = style.textColor;
  context.font = font(700, 20);
  context.fillText(ellipsize(context, bankName, width - 24), x + width / 2, y + 128);
  context.fillStyle = style.mutedColor;
  context.font = font(500, 17);
  context.fillText(ellipsize(context, maskedAccount, width - 24), x + width / 2, y + 164);
}

/**
 * Vertically stacked bank block: LABEL / logo / bank name / masked account.
 * Everything centered within [x, x+w].
 */
function drawBankBlock(
  ctx: CanvasRenderingContext2D,
  label: string,
  bankName: string,
  masked: string,
  bank: BankRow | Bank | undefined,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  font: (weight: number, size: number) => string,
) {
  // Card background
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();

  const cx = x + w / 2;

  // Label
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#94a3b8";
  ctx.font = font(700, 16);
  ctx.fillText(label, cx, y + 30);

  // Logo (image or initials fallback)
  const logoSize = 68;
  const lx = cx - logoSize / 2;
  const ly = y + 46;
  if (logo) {
    ctx.save();
    roundRect(ctx, lx, ly, logoSize, logoSize, 14);
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(lx, ly, logoSize, logoSize);
    const scale = Math.min(logoSize / logo.width, logoSize / logo.height);
    const dw = logo.width * scale;
    const dh = logo.height * scale;
    ctx.drawImage(logo, lx + (logoSize - dw) / 2, ly + (logoSize - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    const r = logoSize / 2;
    ctx.fillStyle = bank?.color ?? "#1f6e57";
    ctx.beginPath();
    ctx.arc(cx, ly + r, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = font(700, 22);
    ctx.textBaseline = "middle";
    ctx.fillText(getInitials(bankName), cx, ly + r);
    ctx.textBaseline = "alphabetic";
  }

  // Bank name
  ctx.fillStyle = "#0f172a";
  ctx.font = font(700, 22);
  ctx.textAlign = "center";
  const nameText = ellipsize(ctx, bankName, w - 20);
  ctx.fillText(nameText, cx, ly + logoSize + 34);

  // Masked account
  ctx.fillStyle = "#64748b";
  ctx.font = font(500, 20);
  ctx.fillText(masked, cx, ly + logoSize + 62);
}

function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
  return t + "…";
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines) lines[maxLines - 1] = ellipsize(ctx, lines[maxLines - 1], maxWidth);
  lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineHeight));
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function shareReceipt(txn: Transaction, options: { demo?: boolean } = {}) {
  try {
    const blob = await renderReceiptImage(txn);
    const file = new File([blob], `receipt-${txn.txnId || "demo"}.png`, { type: "image/png" });
    const referenceText = txn.utr.trim() ? ` Reference: ${txn.utr}` : "";
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: "Simulated Test Transaction Receipt",
        text: `Simulated test transaction for ₹${txn.amount.toFixed(2)} to ${txn.beneficiaryName}. No actual bank or UPI transfer was made.${referenceText}`,
      });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${txn.txnId || "demo"}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    console.error("[shareReceipt]", e);
  }
}

async function imageBlobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string"
      ? resolve(reader.result)
      : reject(new Error("Could not read the generated receipt image."));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the generated receipt image."));
    reader.readAsDataURL(blob);
  });
}

export async function renderReceiptPdf(
  txn: Transaction,
  settings: ReturnType<typeof getSettings> = getSettings(),
): Promise<Blob> {
  const image = await renderReceiptImage(txn, settings);
  const imageData = await imageBlobToDataUrl(image);
  const { jsPDF } = await import("jspdf");
  const pageWidth = 612;
  const pageHeight = 990;
  const doc = new jsPDF({ orientation: "p", unit: "pt", format: [pageWidth, pageHeight], compress: true });
  doc.addImage(imageData, "PNG", 0, 0, pageWidth, pageHeight, undefined, "FAST");
  return doc.output("blob");
}

export async function shareReceiptPdf(
  txn: Transaction,
  settings: ReturnType<typeof getSettings> = getSettings(),
): Promise<void> {
  const blob = await renderReceiptPdf(txn, settings);
  const reference = txn.txnId.replace(/[^A-Za-z0-9_-]/g, "") || "demo";
  const filename = `simulated-receipt-${reference}.pdf`;
  const file = new File([blob], filename, { type: "application/pdf" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };

  if (typeof nav.share === "function" && nav.canShare?.({ files: [file] })) {
    try {
      const referenceText = txn.utr.trim() ? ` Saved test reference: ${txn.utr}` : "";
      await nav.share({
        files: [file],
        title: "Simulated Test Transaction Receipt",
        text: `Simulated test transaction for ₹${txn.amount.toFixed(2)} to ${txn.beneficiaryName}. No actual bank or UPI transfer was made.${referenceText}`,
      });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
