import type { Transaction } from "@/lib/upi-store";
import { rupeesInWords } from "@/lib/amount-in-words";
import { getBankByName, getBank } from "@/lib/banks";

/**
 * Render a payment receipt as a PNG image (matching reference style).
 * Returns a Blob ready for sharing or download.
 */
export async function renderReceiptImage(txn: Transaction): Promise<Blob> {
  const W = 720;
  const H = 1100;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Green outer background
  ctx.fillStyle = "#1f6e57";
  ctx.fillRect(0, 0, W, H);

  // White inner card
  const cardX = 36, cardY = 56, cardW = W - 72, cardH = H - 112, r = 28;
  roundRect(ctx, cardX, cardY, cardW, cardH, r);
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  // Success circle + check
  ctx.fillStyle = "#1f6e57";
  ctx.beginPath();
  ctx.arc(W / 2, cardY + 76, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 14, cardY + 78);
  ctx.lineTo(W / 2 - 2, cardY + 90);
  ctx.lineTo(W / 2 + 18, cardY + 66);
  ctx.stroke();

  // Payment Successful
  ctx.fillStyle = "#1f6e57";
  ctx.font = "700 28px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Payment Successful", W / 2, cardY + 150);

  // Receiver name
  ctx.fillStyle = "#0f172a";
  ctx.font = "700 24px system-ui, sans-serif";
  ctx.fillText(txn.beneficiaryName.toUpperCase(), W / 2, cardY + 192);

  // Amount big
  ctx.fillStyle = "#1f6e57";
  ctx.font = "700 56px system-ui, sans-serif";
  ctx.fillText(`₹${txn.amount.toFixed(2)}`, W / 2, cardY + 280);

  // Paid in a flash pill
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
  const pillText = `⚡  Paid in a flash  |  ${time}, ${date}`;
  ctx.font = "500 16px system-ui, sans-serif";
  const pw = ctx.measureText(pillText).width + 36;
  const px = (W - pw) / 2;
  const py = cardY + 308;
  roundRect(ctx, px, py, pw, 36, 18);
  ctx.fillStyle = "#e6f3ec";
  ctx.fill();
  ctx.fillStyle = "#1f6e57";
  ctx.fillText(pillText, W / 2, py + 24);

  // Divider start
  let y = cardY + 380;
  const leftX = cardX + 40;
  const rightX = cardX + cardW - 40;

  const rows: Array<[string, string]> = [
    ["Date & Time", `${time}, ${date}`],
    ["Amount", `₹${txn.amount.toFixed(2)}`],
    ["Amount in Words", rupeesInWords(txn.amount)],
  ];

  ctx.textAlign = "left";
  ctx.font = "500 18px system-ui, sans-serif";
  for (const [label, val] of rows) {
    ctx.fillStyle = "#475569";
    ctx.fillText(label, leftX, y);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "right";
    wrapText(ctx, val, rightX, y, cardW - 200, 22);
    ctx.textAlign = "left";
    y += 50;
  }

  // From
  y += 6;
  const fromBank = txn.fromBankId ? getBank(txn.fromBankId) : undefined;
  drawBankRow(ctx, "From", fromBank?.name ?? txn.fromBankName ?? "", txn.fromAccountMasked ?? "", fromBank?.color ?? "#1f6e57", leftX, rightX, y);
  y += 64;

  // To
  const toBank = getBank(txn.bankId) ?? getBankByName(txn.bankName);
  const toMask = txn.accountNumber ? `XXXX${txn.accountNumber.slice(-4)}` : (txn.upiId ?? "");
  drawBankRow(ctx, "To", toBank?.name ?? txn.bankName, toMask, toBank?.color ?? "#1f6e57", leftX, rightX, y);
  y += 64;

  // UTR
  ctx.fillStyle = "#475569";
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.fillText("UTR Number", leftX, y);
  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "right";
  ctx.fillText(txn.utr, rightX, y);
  ctx.textAlign = "left";

  // Footer
  ctx.fillStyle = "#64748b";
  ctx.font = "500 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Powered by UPI  •  ${fromBank?.name ?? txn.fromBankName ?? "Bank"}`, W / 2, cardY + cardH - 28);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob fail"))), "image/png", 0.95);
  });
}

function drawBankRow(ctx: CanvasRenderingContext2D, label: string, bankName: string, masked: string, color: string, leftX: number, rightX: number, y: number) {
  ctx.fillStyle = "#475569";
  ctx.font = "500 18px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, leftX, y);

  // Circle bank dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(rightX - 230, y - 6, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText((bankName || "?").slice(0, 1).toUpperCase(), rightX - 230, y - 2);

  ctx.fillStyle = "#0f172a";
  ctx.font = "600 17px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(bankName, rightX - 210, y - 4);
  ctx.fillStyle = "#64748b";
  ctx.font = "500 14px system-ui, sans-serif";
  ctx.fillText(masked, rightX - 210, y + 16);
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  const lines: string[] = [];
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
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
    // Fallback: download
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
