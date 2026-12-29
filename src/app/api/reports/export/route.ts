import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getUserAccessibleAccountIds } from "@/lib/account-helpers";
import {
  ACCOUNT_TYPE_LABELS,
  formatDateID,
  formatMonthYearID,
  getMonthDateRange,
} from "@/lib/format";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const monthParam =
    searchParams.get("month") ||
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const accountId = searchParams.get("accountId") || "ALL";
  const accountType = searchParams.get("accountType") || "ALL";

  const [year, month] = monthParam.split("-").map(Number);
  const { start, end } = getMonthDateRange(year, month);
  const monthLabel = formatMonthYearID(year, month);

  const accessibleIds = await getUserAccessibleAccountIds(user.id);
  const allAccounts = await prisma.account.findMany({
    where: { id: { in: accessibleIds } },
    select: { id: true, name: true, type: true },
  });

  let targetAccounts = allAccounts;
  if (accountId !== "ALL") {
    targetAccounts = allAccounts.filter((a) => a.id === accountId);
  } else if (accountType === "PERSONAL" || accountType === "SHARED") {
    targetAccounts = allAccounts.filter((a) => a.type === accountType);
  }
  const targetIds = targetAccounts.map((a) => a.id);

  const transactions = await prisma.transaction.findMany({
    where: {
      date: { gte: start, lte: end },
      OR: [
        { accountId: { in: targetIds } },
        { toAccountId: { in: targetIds } },
      ],
    },
    include: {
      account: { select: { name: true, type: true } },
      toAccount: { select: { name: true } },
      category: { select: { name: true, type: true } },
      createdBy: { select: { name: true } },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });

  let totalIncome = 0;
  let totalExpense = 0;
  const catMap = new Map<string, { name: string; type: string; count: number; total: number }>();

  for (const tx of transactions) {
    if (!targetIds.includes(tx.accountId)) continue;
    if (tx.type === "INCOME") {
      totalIncome += tx.amount;
      const key = `INCOME:${tx.category?.name || "Tanpa Kategori"}`;
      const cur = catMap.get(key) || {
        name: tx.category?.name || "Tanpa Kategori",
        type: "Pemasukan",
        count: 0,
        total: 0,
      };
      cur.count += 1;
      cur.total += tx.amount;
      catMap.set(key, cur);
    } else if (tx.type === "EXPENSE") {
      totalExpense += tx.amount;
      const key = `EXPENSE:${tx.category?.name || "Tanpa Kategori"}`;
      const cur = catMap.get(key) || {
        name: tx.category?.name || "Tanpa Kategori",
        type: "Pengeluaran",
        count: 0,
        total: 0,
      };
      cur.count += 1;
      cur.total += tx.amount;
      catMap.set(key, cur);
    }
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "KeepOnTrack Finance";
  workbook.created = new Date();

  const IDR_FORMAT = '"Rp" #,##0;-"Rp" #,##0;"Rp" 0';

  // ================= SHEET 1: RINGKASAN BULANAN =================
  const summarySheet = workbook.addWorksheet("Ringkasan Bulanan", {
    views: [{ showGridLines: true }],
  });

  summarySheet.columns = [
    { key: "a", width: 28 },
    { key: "b", width: 18 },
    { key: "c", width: 16 },
    { key: "d", width: 22 },
    { key: "e", width: 14 },
  ];

  // Title banner
  summarySheet.mergeCells("A1:E1");
  const titleCell = summarySheet.getCell("A1");
  titleCell.value = `LAPORAN KEUANGAN BULANAN — ${monthLabel.toUpperCase()}`;
  titleCell.font = { name: "Calibri", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D4ED8" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  summarySheet.getRow(1).height = 34;

  summarySheet.mergeCells("A2:E2");
  const subCell = summarySheet.getCell("A2");
  subCell.value = `KeepOnTrack Finance • Pengguna: ${user.name} • Diekspor: ${formatDateID(new Date())}`;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF1E3A8A" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFF6FF" } };
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  summarySheet.getRow(2).height = 22;

  summarySheet.addRow([]);

  // KPI Section
  const kpiHeader = summarySheet.addRow(["RINGKASAN ARUS KAS", "", "", "NOMINAL", ""]);
  kpiHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
  kpiHeader.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2563EB" } };
  });
  summarySheet.mergeCells(`A${kpiHeader.number}:C${kpiHeader.number}`);
  summarySheet.mergeCells(`D${kpiHeader.number}:E${kpiHeader.number}`);

  const kpiRows: Array<[string, number, string]> = [
    ["Total Pemasukan", totalIncome, "FF059669"],
    ["Total Pengeluaran", totalExpense, "FFDC2626"],
    ["Arus Kas Bersih (Selisih)", totalIncome - totalExpense, "FF1D4ED8"],
  ];

  for (const [label, value, color] of kpiRows) {
    const r = summarySheet.addRow([label, "", "", value, ""]);
    summarySheet.mergeCells(`A${r.number}:C${r.number}`);
    summarySheet.mergeCells(`D${r.number}:E${r.number}`);
    r.getCell(1).font = { bold: true, size: 11 };
    const valCell = r.getCell(4);
    valCell.numFmt = IDR_FORMAT;
    valCell.font = { bold: true, size: 11, color: { argb: color } };
    valCell.alignment = { horizontal: "right" };
    r.height = 22;
  }

  summarySheet.addRow([]);

  // Category Breakdown Table
  const catTitle = summarySheet.addRow([
    "Kategori",
    "Tipe",
    "Jml Transaksi",
    "Total Nominal",
    "Persentase",
  ]);
  catTitle.font = { bold: true, color: { argb: "FFFFFFFF" } };
  catTitle.height = 24;
  catTitle.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E40AF" } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });

  const sortedCats = Array.from(catMap.values()).sort((a, b) => {
    if (a.type !== b.type) return a.type === "Pemasukan" ? -1 : 1;
    return b.total - a.total;
  });

  sortedCats.forEach((cat, idx) => {
    const denom = cat.type === "Pemasukan" ? totalIncome : totalExpense;
    const pct = denom > 0 ? cat.total / denom : 0;
    const row = summarySheet.addRow([cat.name, cat.type, cat.count, cat.total, pct]);
    row.getCell(3).alignment = { horizontal: "center" };
    row.getCell(4).numFmt = IDR_FORMAT;
    row.getCell(4).alignment = { horizontal: "right" };
    row.getCell(5).numFmt = "0.0%";
    row.getCell(5).alignment = { horizontal: "right" };
    if (idx % 2 === 1) {
      row.eachCell((c) => {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      });
    }
  });

  // ================= SHEET 2: DETAIL TRANSAKSI =================
  const detailSheet = workbook.addWorksheet("Detail Transaksi", {
    views: [{ state: "frozen", ySplit: 3 }],
  });

  detailSheet.columns = [
    { key: "no", width: 6 },
    { key: "date", width: 15 },
    { key: "account", width: 22 },
    { key: "accType", width: 12 },
    { key: "type", width: 14 },
    { key: "category", width: 22 },
    { key: "description", width: 32 },
    { key: "createdBy", width: 18 },
    { key: "income", width: 18 },
    { key: "expense", width: 18 },
  ];

  detailSheet.mergeCells("A1:J1");
  const dTitle = detailSheet.getCell("A1");
  dTitle.value = `DETAIL TRANSAKSI — ${monthLabel.toUpperCase()}`;
  dTitle.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  dTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D4ED8" } };
  dTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  detailSheet.getRow(1).height = 30;

  detailSheet.addRow([]);

  const headerRow = detailSheet.addRow([
    "No",
    "Tanggal",
    "Rekening",
    "Jenis Rek.",
    "Tipe",
    "Kategori",
    "Deskripsi",
    "Dicatat Oleh",
    "Pemasukan (Rp)",
    "Pengeluaran (Rp)",
  ]);
  headerRow.height = 24;
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2563EB" } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
  });

  const startDataRow = 4;
  transactions.forEach((tx, idx) => {
    const inSource = targetIds.includes(tx.accountId);
    const inDest = tx.toAccountId ? targetIds.includes(tx.toAccountId) : false;

    const inc =
      (tx.type === "INCOME" && inSource) || (tx.type === "TRANSFER" && !inSource && inDest)
        ? tx.amount
        : 0;
    const exp =
      (tx.type === "EXPENSE" && inSource) || (tx.type === "TRANSFER" && inSource && !inDest)
        ? tx.amount
        : 0;

    const typeLabel =
      tx.type === "INCOME"
        ? "Pemasukan"
        : tx.type === "EXPENSE"
        ? "Pengeluaran"
        : "Transfer";

    const row = detailSheet.addRow([
      idx + 1,
      formatDateID(tx.date),
      tx.type === "TRANSFER" && tx.toAccount
        ? `${tx.account.name} → ${tx.toAccount.name}`
        : tx.account.name,
      ACCOUNT_TYPE_LABELS[tx.account.type] || tx.account.type,
      typeLabel,
      tx.type === "TRANSFER"
        ? "Transfer"
        : tx.category?.name || "Tanpa Kategori",
      tx.description,
      tx.createdBy.name,
      inc,
      exp,
    ]);

    row.getCell(1).alignment = { horizontal: "center" };
    row.getCell(9).numFmt = IDR_FORMAT;
    row.getCell(9).font = inc > 0 ? { color: { argb: "FF059669" }, bold: true } : {};
    row.getCell(10).numFmt = IDR_FORMAT;
    row.getCell(10).font = exp > 0 ? { color: { argb: "FFDC2626" }, bold: true } : {};

    if (idx % 2 === 1) {
      row.eachCell((c) => {
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      });
    }
  });

  const endDataRow = startDataRow + transactions.length - 1;
  const totalRow = detailSheet.addRow([
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "TOTAL",
    transactions.length > 0 ? { formula: `SUM(I${startDataRow}:I${endDataRow})` } : 0,
    transactions.length > 0 ? { formula: `SUM(J${startDataRow}:J${endDataRow})` } : 0,
  ]);
  totalRow.height = 26;
  totalRow.font = { bold: true, size: 11 };
  totalRow.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
  });
  totalRow.getCell(9).numFmt = IDR_FORMAT;
  totalRow.getCell(10).numFmt = IDR_FORMAT;

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `Laporan-Keuangan-${monthParam}.xlsx`;

  return new NextResponse(buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
