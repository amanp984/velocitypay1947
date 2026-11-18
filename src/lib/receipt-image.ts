import { listBanks, type BankRow, type Transaction } from "@/lib/upi-store";
import { rupeesInWords } from "@/lib/amount-in-words";
import { getBankByName, getBank, type Bank } from "@/lib/banks";
import { getInitials } from "@/lib/initials";
import { getSettings, FONTS } from "@/lib/app-settings";
import { statusUi } from "@/lib/txn-status";
import { maskPhonePeAccount } from "@/lib/pure-phone-history";
import upiPoweredStrip from "@/assets/upi-powered-strip.png.asset.json";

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
export async function renderReceiptImage(txn: Transaction): Promise<Blob> {
  const s = getSettings();
  const phonePe = s.uiPreset === "phone-pe" && s.phonePeConfig.enabled;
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
    : s.uiPreset === "pure-phone-style"
      ? FONTS[s.purePhoneStyleConfig.fontKey]?.family ?? FONTS.roboto.family
      : FONTS.jakarta.family;
  const font = (weight: number, size: number) =>
    `${weight} ${Math.round(size * (phonePe ? s.phonePeConfig.receipt.fontSizeScale : s.receiptFontScale || 1))}px ${fontFamily}, system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;

  // Palette — configurable via admin
  const txnStatus = statusUi(txn.status);
  const purePhone = s.uiPreset === "pure-phone-style";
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
  const pillText = `⚡  Paid in a flash  |  ${time}, ${date}`;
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

  if (s.uiPreset === "naaavii" || s.uiPreset === "pure-phone-style" || phonePe) {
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
  const toMasked = phonePe ? (txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : (txn.upiId ?? "")) : (txn.accountNumber ? `XXXX${txn.accountNumber.slice(-4)}` : (txn.upiId ?? ""));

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
    ...(showTransaction ? [[phonePe ? s.phonePeConfig.receipt.labels.transactionId : "Transaction ID", txn.txnId] as [string, string]] : []),
    ...(showTransaction && txn.utr.trim() ? [[phonePe ? s.phonePeConfig.receipt.labels.reference : "Simulated Reference", txn.utr] as [string, string]] : []),
    ...(phonePe && s.phonePeConfig.receipt.showDateTime ? [[s.phonePeConfig.receipt.labels.dateTime, `${date} · ${time}`] as [string, string]] : []),
    ...(phonePe && s.phonePeConfig.receipt.showPaymentMethod ? [[s.phonePeConfig.receipt.labels.paymentMethod, txn.upiId ? "UPI · simulated" : "Bank account · simulated"] as [string, string]] : []),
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

  if (!phonePe && s.uiPreset !== "pure-phone-style" && s.bannerVisible !== false) {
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
  const brand = phonePe
    ? s.phonePeConfig.receipt.footerBrand || s.appName || "PayFlow"
    : s.uiPreset === "pure-phone-style"
    ? s.purePhoneStyleConfig.appName || s.appName || "PayFlow"
    : s.receiptBankName || s.appName || "FreedomPay";
  const footer = phonePe
    ? `${brand}  •  SIMULATED TRANSACTION RECEIPT · NOT BANK CONFIRMED  •  ${s.phonePeConfig.receipt.footer}`
    : `${s.receiptPoweredBy || "Powered by UPI"}  •  ${brand}`;
  ctx.fillText(footer, W / 2, cardY + cardH - (phonePe ? 92 : 30));
  if (phonePe) {
    ctx.fillStyle = "#64748b";
    ctx.font = font(500, 20);
    ctx.fillText(s.phonePeConfig.receipt.labels.poweredBy, W / 2, cardY + cardH - 60);
    const poweredImage = await loadImage(upiPoweredStrip.url);
    if (poweredImage) {
      const maxWidth = 180;
      const maxHeight = 30;
      const scale = Math.min(maxWidth / poweredImage.width, maxHeight / poweredImage.height);
      const width = poweredImage.width * scale;
      const height = poweredImage.height * scale;
      ctx.drawImage(poweredImage, (W - width) / 2, cardY + cardH - 48, width, height);
    }
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob fail"))), "image/png", 1);
  });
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
        title: options.demo ? "Demo Transaction Receipt" : "Payment Receipt",
        text: options.demo
          ? `Simulated demo transaction for ₹${txn.amount.toFixed(2)} to ${txn.beneficiaryName}. No actual bank or UPI transfer was made.${referenceText}`
          : `Paid ₹${txn.amount.toFixed(2)} to ${txn.beneficiaryName}.${referenceText}`,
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
