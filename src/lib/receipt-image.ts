import type { Transaction } from "@/lib/upi-store";
import { rupeesInWords } from "@/lib/amount-in-words";
import { getBankByName, getBank, type Bank } from "@/lib/banks";
import { getInitials } from "@/lib/initials";
import { getSettings } from "@/lib/app-settings";

import bannerCashback from "@/assets/receipt-banners/cashback.png.asset.json";
import bannerCreditCard from "@/assets/receipt-banners/credit-card.png.asset.json";
import bannerInsurance from "@/assets/receipt-banners/insurance.png.asset.json";
import bannerLoan from "@/assets/receipt-banners/loan.png.asset.json";
import bannerTravel from "@/assets/receipt-banners/travel.png.asset.json";

const BANNERS = [bannerCashback, bannerCreditCard, bannerInsurance, bannerLoan, bannerTravel];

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
 * Render a payment receipt as a PNG image (matching reference style).
 * High-resolution 1080px wide, with actual bank logos and a random promo banner.
 */
export async function renderReceiptImage(txn: Transaction): Promise<Blob> {
  const W = 1080;
  const H = 1650;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Green outer background
  ctx.fillStyle = "#1f6e57";
  ctx.fillRect(0, 0, W, H);

  // White inner card
  const cardX = 54, cardY = 84, cardW = W - 108, cardH = H - 168, r = 42;
  roundRect(ctx, cardX, cardY, cardW, cardH, r);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // ── Success circle + check ────────────────────────────────────────────
  const checkCx = W / 2;
  const checkCy = cardY + 120;
  ctx.fillStyle = "#1f6e57";
  ctx.beginPath();
  ctx.arc(checkCx, checkCy, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(checkCx - 22, checkCy + 2);
  ctx.lineTo(checkCx - 4, checkCy + 20);
  ctx.lineTo(checkCx + 26, checkCy - 14);
  ctx.stroke();

  // Payment Successful
  const s = getSettings();
  ctx.fillStyle = "#1f6e57";
  ctx.font = "700 44px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(s.successMessage || "Payment Successful", W / 2, cardY + 230);

  // Receiver name
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 36px system-ui, sans-serif";
  ctx.fillText(txn.beneficiaryName.toUpperCase(), W / 2, cardY + 288);

  // Amount big
  ctx.fillStyle = "#1f6e57";
  ctx.font = "700 84px system-ui, sans-serif";
  ctx.fillText(`₹${txn.amount.toFixed(2)}`, W / 2, cardY + 410);

  // Paid in a flash pill
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
  const pillText = `⚡  Paid in a flash  |  ${time}, ${date}`;
  ctx.font = "500 24px system-ui, sans-serif";
  const pw = ctx.measureText(pillText).width + 56;
  const px = (W - pw) / 2;
  const py = cardY + 450;
  const ph = 54;
  roundRect(ctx, px, py, pw, ph, 27);
  ctx.fillStyle = "#e6f3ec";
  ctx.fill();
  ctx.fillStyle = "#1f6e57";
  ctx.textBaseline = "middle";
  ctx.fillText(pillText, W / 2, py + ph / 2);
  ctx.textBaseline = "alphabetic";

  // ── Details ───────────────────────────────────────────────────────────
  const leftX = cardX + 60;
  const rightX = cardX + cardW - 60;
  let y = cardY + 580;
  const rowGap = 82;

  ctx.textAlign = "left";
  ctx.font = "500 28px system-ui, sans-serif";
  const simpleRows: Array<[string, string]> = [
    ["Date & Time", `${time}, ${date}`],
    ["Amount", `₹${txn.amount.toFixed(2)}`],
    ["Amount in Words", rupeesInWords(txn.amount)],
  ];
  for (const [label, val] of simpleRows) {
    ctx.fillStyle = "#64748b";
    ctx.textAlign = "left";
    ctx.fillText(label, leftX, y);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "right";
    ctx.fillText(val, rightX, y);
    y += rowGap;
  }

  // Value column for From/To rows (bank icon starts here, right-aligned block)
  // Compute widest bank name to right-align both rows uniformly.
  const norm = (s: string) => {
    const last = (s || "").replace(/\D/g, "").slice(-4);
    return last ? `XXXX${last}` : (s || "");
  };
  const fromBank = txn.fromBankId ? getBank(txn.fromBankId) : getBankByName(txn.fromBankName);
  const toBank = getBank(txn.bankId) ?? getBankByName(txn.bankName);
  const fromBankName = fromBank?.name ?? txn.fromBankName ?? "";
  const toBankName = toBank?.name ?? txn.bankName ?? "";
  const fromMasked = norm(txn.fromAccountMasked ?? "");
  const toMasked = txn.accountNumber ? `XXXX${txn.accountNumber.slice(-4)}` : (txn.upiId ?? "");

  // Preload bank logos in parallel
  const [fromLogo, toLogo] = await Promise.all([
    fromBank?.logoUrl ? loadImage(fromBank.logoUrl) : Promise.resolve(null),
    toBank?.logoUrl ? loadImage(toBank.logoUrl) : Promise.resolve(null),
  ]);

  // Row spacing wider for bank rows to breathe
  y += 12;
  await drawBankRow(ctx, "From", fromBankName, fromMasked, fromBank, fromLogo, leftX, rightX, y);
  y += 110;
  await drawBankRow(ctx, "To", toBankName, toMasked, toBank, toLogo, leftX, rightX, y);
  y += 110;

  // UTR
  ctx.fillStyle = "#64748b";
  ctx.font = "500 28px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("UTR Number", leftX, y);
  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "right";
  ctx.fillText(txn.utr, rightX, y);

  // ── Promotional banner (random) ───────────────────────────────────────
  const banner = BANNERS[Math.floor(Math.random() * BANNERS.length)];
  const bannerImg = await loadImage(banner.url);
  if (bannerImg) {
    const bx = cardX + 40;
    const bw = cardW - 80;
    const bh = Math.round((bannerImg.height / bannerImg.width) * bw);
    const by = cardY + cardH - bh - 110;
    // Rounded clip
    ctx.save();
    roundRect(ctx, bx, by, bw, bh, 28);
    ctx.clip();
    ctx.drawImage(bannerImg, bx, by, bw, bh);
    ctx.restore();
  }

  // Footer
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  const footer = `${s.receiptPoweredBy || "Powered by UPI"}  •  ${s.receiptBankName || "FreedomPay"}`;
  ctx.fillText(footer, W / 2, cardY + cardH - 42);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob fail"))), "image/png", 0.98);
  });
}

async function drawBankRow(
  ctx: CanvasRenderingContext2D,
  label: string,
  bankName: string,
  masked: string,
  bank: Bank | undefined,
  logo: HTMLImageElement | null,
  leftX: number,
  rightX: number,
  y: number,
) {
  // Label on the left column, vertically centered on the row
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#64748b";
  ctx.font = "500 28px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, leftX, y);

  // Right-side content block: [logo]  bank name / masked account
  // Right-align to rightX. Measure widest text line to compute block width.
  ctx.font = "600 30px system-ui, sans-serif";
  const nameWidth = ctx.measureText(bankName).width;
  ctx.font = "500 22px system-ui, sans-serif";
  const maskWidth = ctx.measureText(masked).width;
  const textWidth = Math.max(nameWidth, maskWidth);

  const logoSize = 56;
  const logoGap = 20;
  const blockWidth = logoSize + logoGap + textWidth;
  const blockLeft = rightX - blockWidth;

  // Logo (actual image if present, else colored circle with initials)
  const lx = blockLeft;
  const ly = y - logoSize / 2;
  if (logo) {
    // Draw within a white rounded square to preserve transparency & aspect
    ctx.save();
    roundRect(ctx, lx, ly, logoSize, logoSize, 12);
    ctx.clip();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(lx, ly, logoSize, logoSize);
    // Contain
    const scale = Math.min(logoSize / logo.width, logoSize / logo.height);
    const dw = logo.width * scale;
    const dh = logo.height * scale;
    ctx.drawImage(logo, lx + (logoSize - dw) / 2, ly + (logoSize - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    // Fallback: circle with initials
    const r = logoSize / 2;
    const cx = lx + r;
    const cy = y;
    ctx.fillStyle = bank?.color ?? "#1f6e57";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(getInitials(bankName), cx, cy);
  }

  // Text block (bank name above center, masked below)
  const textX = lx + logoSize + logoGap;
  ctx.textAlign = "left";
  ctx.fillStyle = "#0f172a";
  ctx.font = "600 30px system-ui, sans-serif";
  ctx.fillText(bankName, textX, y - 15);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 22px system-ui, sans-serif";
  ctx.fillText(masked, textX, y + 18);

  ctx.textBaseline = "alphabetic";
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

export async function shareReceipt(txn: Transaction) {
  try {
    const blob = await renderReceiptImage(txn);
    const file = new File([blob], `receipt-${txn.utr}.png`, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
    if (nav.canShare?.({ files: [file] })) {
      await navigator.share({
        files: [file],
        title: "Payment Receipt",
        text: `Paid ₹${txn.amount.toFixed(2)} to ${txn.beneficiaryName}. UTR: ${txn.utr}`,
      });
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${txn.utr}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {
    console.error("[shareReceipt]", e);
  }
}
