/**
 * Professional PDF account statement.
 *
 * Built from the SAME central transaction store used by Balance & History, so
 * admin-edited statuses/UTRs/dates appear identically here.
 */
import { jsPDF } from "jspdf";
import { formatINR, maskAccount, type MyAccount, type Transaction } from "@/lib/upi-store";
import { direction, statusUi, txnMode } from "@/lib/txn-status";
import { fmtDate, fmtTime, statementTotals, withBalances, type StatementRange } from "@/lib/statement";
import { getBankByName } from "@/lib/banks";

const INK = [23, 32, 42] as const;
const MUTED = [110, 122, 138] as const;
const BRAND = [16, 94, 74] as const;
const LINE = [222, 228, 235] as const;
const DEBIT = [198, 40, 40] as const;
const CREDIT = [22, 122, 78] as const;

const money = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function loadLogo(url?: string): Promise<{ data: string; w: number; h: number } | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const data = await new Promise<string>((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result));
      fr.onerror = reject;
      fr.readAsDataURL(blob);
    });
    const dim = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
      img.onerror = () => resolve({ w: 1, h: 1 });
      img.src = data;
    });
    return { data, ...dim };
  } catch {
    return null;
  }
}

export async function buildStatementPdf(
  txns: Transaction[],
  account: MyAccount,
  meta: { filterLabel: string; range: StatementRange },
): Promise<jsPDF> {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 36;

  const totals = statementTotals(txns);
  const { rows, openingBalance, closingBalance } = withBalances(txns, account.balance);
  const bank = getBankByName(account.bankName);
  const logo = await loadLogo(bank?.logoUrl);
  const generated = `${fmtDate(Date.now())} · ${fmtTime(Date.now())}`;
  const period = `${meta.range.from ? fmtDate(new Date(`${meta.range.from}T00:00:00`).getTime()) : "Beginning"} — ${
    meta.range.to ? fmtDate(new Date(`${meta.range.to}T00:00:00`).getTime()) : fmtDate(Date.now())
  }`;

  let page = 1;
  const drawHeader = () => {
    doc.setFillColor(BRAND[0], BRAND[1], BRAND[2]);
    doc.rect(0, 0, W, 96, "F");
    if (logo) {
      const h = 26;
      const w = Math.min(72, (logo.w / logo.h) * h);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(M - 4, 22, w + 12, h + 10, 6, 6, "F");
      try {
        doc.addImage(logo.data, M + 2, 27, w, h);
      } catch {
        /* non-fatal */
      }
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(account.bankName, M + w + 20, 40);
    } else {
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(17);
      doc.text(account.bankName, M, 42);
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(232, 240, 236);
    doc.text("Account Statement", M, 66);
    doc.text(`Statement period: ${period}`, M, 80);
    doc.text(`Generated: ${generated}`, W - M, 66, { align: "right" });
    doc.text(`Filter: ${meta.filterLabel}`, W - M, 80, { align: "right" });
    doc.setFontSize(7);
    doc.text("TEST / SIMULATED TRANSACTION RECORDS · NOT BANK CONFIRMED", M, 92);
  };

  const drawFooter = () => {
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]);
    doc.line(M, H - 42, W - M, H - 42);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(`${account.holderName} · ${maskAccount(account.accountNumber)}`, M, H - 28);
    doc.text(`Page ${page}`, W - M, H - 28, { align: "right" });
    doc.text("This is a computer-generated statement.", W / 2, H - 28, { align: "center" });
  };

  drawHeader();
  let y = 122;

  // Account panel
  doc.setDrawColor(LINE[0], LINE[1], LINE[2]);
  doc.setFillColor(250, 251, 252);
  doc.roundedRect(M, y, W - M * 2, 62, 8, 8, "FD");
  doc.setFontSize(8.5);
  doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
  doc.text("ACCOUNT HOLDER", M + 14, y + 20);
  doc.text("ACCOUNT NUMBER", M + 200, y + 20);
  doc.text("BANK", M + 380, y + 20);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text(account.holderName, M + 14, y + 38);
  doc.text(maskAccount(account.accountNumber), M + 200, y + 38);
  doc.text(account.bankName, M + 380, y + 38);
  if (account.ifsc) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(`IFSC ${account.ifsc}`, M + 380, y + 52);
  }
  y += 80;

  // Summary cards
  const cards: { label: string; value: string; color?: readonly number[] }[] = [
    { label: "Opening balance", value: `Rs ${money(openingBalance)}` },
    { label: "Closing balance", value: `Rs ${money(closingBalance)}` },
    { label: "Total debits", value: `Rs ${money(totals.debit)}`, color: DEBIT },
    { label: "Total credits", value: `Rs ${money(totals.credit)}`, color: CREDIT },
    { label: "Transactions", value: String(totals.count) },
  ];
  const gap = 8;
  const cw = (W - M * 2 - gap * (cards.length - 1)) / cards.length;
  cards.forEach((c, i) => {
    const x = M + i * (cw + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]);
    doc.roundedRect(x, y, cw, 54, 7, 7, "FD");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(c.label.toUpperCase(), x + 9, y + 18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    const col = c.color ?? INK;
    doc.setTextColor(col[0], col[1], col[2]);
    doc.text(c.value, x + 9, y + 38);
  });
  y += 76;

  // Table
  const cols = [
    { key: "date", label: "Date / Time", w: 74 },
    { key: "desc", label: "Description", w: 132 },
    { key: "utr", label: "Sim UTR", w: 92 },
    { key: "appRef", label: "App Reference", w: 132 },
    { key: "status", label: "Status", w: 58 },
    { key: "debit", label: "Debit", w: 62, right: true },
    { key: "credit", label: "Credit", w: 62, right: true },
    { key: "bal", label: "Balance", w: 63, right: true },
  ];
  const tableW = cols.reduce((s, c) => s + c.w, 0);
  const scale = (W - M * 2) / tableW;
  cols.forEach((c) => (c.w = c.w * scale));

  const drawTableHead = () => {
    doc.setFillColor(240, 244, 246);
    doc.rect(M, y, W - M * 2, 22, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(90, 102, 118);
    let x = M;
    cols.forEach((c) => {
      doc.text(c.label.toUpperCase(), c.right ? x + c.w - 6 : x + 6, y + 14, {
        align: c.right ? "right" : "left",
      });
      x += c.w;
    });
    y += 22;
  };
  drawTableHead();

  const rowH = 30;
  for (const t of rows) {
    if (y + rowH > H - 60) {
      drawFooter();
      doc.addPage();
      page += 1;
      drawHeader();
      y = 122;
      drawTableHead();
    }
    const credit = direction(t) === "credit";
    const sui = statusUi(t.status);
    let x = M;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]);
    doc.line(M, y + rowH, W - M, y + rowH);

    // date
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(fmtDate(t.createdAt), x + 6, y + 13);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.setFontSize(7.5);
    doc.text(fmtTime(t.createdAt), x + 6, y + 24);
    x += cols[0].w;

    // description
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(doc.splitTextToSize(t.beneficiaryName, cols[1].w - 12)[0] ?? "", x + 6, y + 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    const sub = [t.type === "received" ? "Money received" : "Money sent", t.bankName || ""]
      .filter(Boolean)
      .join(" · ");
    doc.text(doc.splitTextToSize(sub, cols[1].w - 12)[0] ?? "", x + 6, y + 24);
    x += cols[1].w;

    // utr / mode
    doc.setFontSize(7.5);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(`Sim UTR ${t.utr}`, x + 6, y + 13);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text(txnMode(t), x + 6, y + 24);
    x += cols[2].w;

    // Application-owned reference; the separate UTR field remains above.
    doc.setFontSize(6.5);
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.text(t.txnId, x + 6, y + 19);
    x += cols[3].w;

    // status badge
    const label = sui.label;
    doc.setFontSize(7.5);
    const bw = doc.getTextWidth(label) + 12;
    const rgb = hexToRgb(sui.color);
    const tint = hexToRgb(sui.tint) ?? [240, 244, 246];
    doc.setFillColor(tint[0], tint[1], tint[2]);
    doc.roundedRect(x + 6, y + 8, Math.min(bw, cols[4].w - 10), 14, 7, 7, "F");
    doc.setTextColor(rgb?.[0] ?? 40, rgb?.[1] ?? 40, rgb?.[2] ?? 40);
    doc.setFont("helvetica", "bold");
    doc.text(label, x + 12, y + 18);
    x += cols[4].w;

    // debit / credit
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    if (!credit) {
      doc.setTextColor(DEBIT[0], DEBIT[1], DEBIT[2]);
      doc.text(`- ${money(t.amount)}`, x + cols[5].w - 6, y + 19, { align: "right" });
    } else {
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      doc.text("—", x + cols[5].w - 6, y + 19, { align: "right" });
    }
    x += cols[5].w;
    if (credit) {
      doc.setTextColor(CREDIT[0], CREDIT[1], CREDIT[2]);
      doc.text(`+ ${money(t.amount)}`, x + cols[6].w - 6, y + 19, { align: "right" });
    } else {
      doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
      doc.text("—", x + cols[6].w - 6, y + 19, { align: "right" });
    }
    x += cols[6].w;

    // balance
    doc.setTextColor(INK[0], INK[1], INK[2]);
    doc.setFont("helvetica", "normal");
    doc.text(money(t.balanceAfter), x + cols[7].w - 6, y + 19, { align: "right" });

    y += rowH;
  }

  if (rows.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(MUTED[0], MUTED[1], MUTED[2]);
    doc.text("No transactions for the selected period.", W / 2, y + 26, { align: "center" });
    y += 44;
  }

  // Totals strip
  if (y + 40 > H - 60) {
    drawFooter();
    doc.addPage();
    page += 1;
    drawHeader();
    y = 122;
  }
  doc.setFillColor(246, 249, 248);
  doc.roundedRect(M, y + 8, W - M * 2, 34, 7, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(INK[0], INK[1], INK[2]);
  doc.text(`Total entries: ${totals.count}`, M + 12, y + 29);
  doc.setTextColor(DEBIT[0], DEBIT[1], DEBIT[2]);
  doc.text(`Debits Rs ${money(totals.debit)}`, W / 2 - 40, y + 29);
  doc.setTextColor(CREDIT[0], CREDIT[1], CREDIT[2]);
  doc.text(`Credits Rs ${money(totals.credit)}`, W - M - 12, y + 29, { align: "right" });

  drawFooter();
  return doc;
}

function hexToRgb(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  if (!m) return null;
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}

export async function downloadStatementPdf(
  txns: Transaction[],
  account: MyAccount,
  meta: { filterLabel: string; range: StatementRange },
  name = "statement",
) {
  const doc = await buildStatementPdf(txns, account, meta);
  doc.save(`Statement-${name}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export { formatINR };
