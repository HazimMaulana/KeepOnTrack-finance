import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getUserAccessibleAccountIds } from "@/lib/account-helpers";
import { formatMonthYearID, getMonthDateRange } from "@/lib/format";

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

  const accessibleIds = await getUserAccessibleAccountIds(user.id);
  const allAccounts = await prisma.account.findMany({
    where: { id: { in: accessibleIds } },
    select: { id: true, name: true, type: true, category: true, color: true },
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
      account: { select: { id: true, name: true, type: true, color: true } },
      toAccount: { select: { id: true, name: true, type: true, color: true } },
      category: { select: { id: true, name: true, type: true, color: true, icon: true } },
      createdBy: { select: { id: true, name: true, username: true } },
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });

  let totalIncome = 0;
  let totalExpense = 0;
  let totalTransfer = 0;

  const categoryMap = new Map<
    string,
    { name: string; type: string; color: string; count: number; total: number }
  >();
  const accountSummaryMap = new Map<
    string,
    { id: string; name: string; type: string; income: number; expense: number; net: number; count: number }
  >();

  for (const acc of targetAccounts) {
    accountSummaryMap.set(acc.id, {
      id: acc.id,
      name: acc.name,
      type: acc.type,
      income: 0,
      expense: 0,
      net: 0,
      count: 0,
    });
  }

  let runningNet = 0;
  const rows = transactions.map((tx) => {
    const inSource = targetIds.includes(tx.accountId);
    const inDest = tx.toAccountId ? targetIds.includes(tx.toAccountId) : false;

    let incomeAmount = 0;
    let expenseAmount = 0;

    if (tx.type === "INCOME" && inSource) {
      incomeAmount = tx.amount;
      totalIncome += tx.amount;
      runningNet += tx.amount;

      const accStat = accountSummaryMap.get(tx.accountId);
      if (accStat) {
        accStat.income += tx.amount;
        accStat.net = accStat.income - accStat.expense;
        accStat.count += 1;
      }

      const catKey = `INCOME:${tx.category?.name || "Tanpa Kategori"}`;
      const cat = categoryMap.get(catKey) || {
        name: tx.category?.name || "Tanpa Kategori",
        type: "INCOME",
        color: tx.category?.color || "#1d4ed8",
        count: 0,
        total: 0,
      };
      cat.count += 1;
      cat.total += tx.amount;
      categoryMap.set(catKey, cat);
    } else if (tx.type === "EXPENSE" && inSource) {
      expenseAmount = tx.amount;
      totalExpense += tx.amount;
      runningNet -= tx.amount;

      const accStat = accountSummaryMap.get(tx.accountId);
      if (accStat) {
        accStat.expense += tx.amount;
        accStat.net = accStat.income - accStat.expense;
        accStat.count += 1;
      }

      const catKey = `EXPENSE:${tx.category?.name || "Tanpa Kategori"}`;
      const cat = categoryMap.get(catKey) || {
        name: tx.category?.name || "Tanpa Kategori",
        type: "EXPENSE",
        color: tx.category?.color || "#64748b",
        count: 0,
        total: 0,
      };
      cat.count += 1;
      cat.total += tx.amount;
      categoryMap.set(catKey, cat);
    } else if (tx.type === "TRANSFER") {
      totalTransfer += tx.amount;
      if (inSource && !inDest) {
        expenseAmount = tx.amount;
        runningNet -= tx.amount;
      } else if (!inSource && inDest) {
        incomeAmount = tx.amount;
        runningNet += tx.amount;
      }
    }

    return {
      id: tx.id,
      date: tx.date,
      type: tx.type,
      accountName: tx.account.name,
      accountType: tx.account.type,
      toAccountName: tx.toAccount?.name || null,
      categoryName:
        tx.type === "TRANSFER"
          ? "Transfer Antar Rekening"
          : tx.category?.name || "Tanpa Kategori",
      categoryColor: tx.category?.color || "#2563eb",
      description: tx.description,
      notes: tx.notes,
      createdByName: tx.createdBy.name,
      amount: tx.amount,
      incomeAmount,
      expenseAmount,
      runningNet,
    };
  });

  const categorySummary = Array.from(categoryMap.values())
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === "INCOME" ? -1 : 1;
      return b.total - a.total;
    })
    .map((c) => {
      const denom = c.type === "INCOME" ? totalIncome : totalExpense;
      return {
        ...c,
        percentage: denom > 0 ? Math.round((c.total / denom) * 1000) / 10 : 0,
      };
    });

  return NextResponse.json({
    month: monthParam,
    monthLabel: formatMonthYearID(year, month),
    summary: {
      totalIncome,
      totalExpense,
      netCashflow: totalIncome - totalExpense,
      totalTransfer,
      transactionCount: rows.length,
    },
    accountSummary: Array.from(accountSummaryMap.values()),
    categorySummary,
    rows,
  });
}
