import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  computeAccountBalances,
  getUserAccessibleAccountIds,
} from "@/lib/account-helpers";
import { formatShortMonthID, getMonthDateRange } from "@/lib/format";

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
  const monthsCount = Math.min(Math.max(Number(searchParams.get("months") || 6), 3), 12);
  const accountId = searchParams.get("accountId") || "ALL";
  const accountType = searchParams.get("accountType") || "ALL";

  const [year, month] = monthParam.split("-").map(Number);

  const accessibleIds = await getUserAccessibleAccountIds(user.id);
  const accounts = await prisma.account.findMany({
    where: { id: { in: accessibleIds } },
    select: {
      id: true,
      name: true,
      type: true,
      category: true,
      color: true,
      initialBalance: true,
    },
  });

  let filteredAccounts = accounts;
  if (accountId !== "ALL") {
    filteredAccounts = accounts.filter((a) => a.id === accountId);
  } else if (accountType === "PERSONAL" || accountType === "SHARED") {
    filteredAccounts = accounts.filter((a) => a.type === accountType);
  }

  const targetIds = filteredAccounts.map((a) => a.id);
  const balanceMap = await computeAccountBalances(targetIds);

  const totalBalance = targetIds.reduce((sum, id) => sum + (balanceMap.get(id) ?? 0), 0);
  const personalBalance = filteredAccounts
    .filter((a) => a.type === "PERSONAL")
    .reduce((sum, a) => sum + (balanceMap.get(a.id) ?? 0), 0);
  const sharedBalance = filteredAccounts
    .filter((a) => a.type === "SHARED")
    .reduce((sum, a) => sum + (balanceMap.get(a.id) ?? 0), 0);

  const { start: currentStart, end: currentEnd } = getMonthDateRange(year, month);
  const prevDate = new Date(Date.UTC(year, month - 2, 1));
  const { start: prevStart, end: prevEnd } = getMonthDateRange(
    prevDate.getUTCFullYear(),
    prevDate.getUTCMonth() + 1
  );

  // Range for multi-month series
  const seriesStartDate = new Date(Date.UTC(year, month - monthsCount, 1, 0, 0, 0, 0));

  const txs = await prisma.transaction.findMany({
    where: {
      accountId: { in: targetIds },
      type: { in: ["INCOME", "EXPENSE"] },
      date: { gte: seriesStartDate, lte: currentEnd },
    },
    include: {
      category: { select: { id: true, name: true, color: true, icon: true } },
    },
    orderBy: { date: "asc" },
  });

  let currentIncome = 0;
  let currentExpense = 0;
  let prevIncome = 0;
  let prevExpense = 0;

  const expenseByCat = new Map<
    string,
    { id: string; name: string; color: string; amount: number; count: number }
  >();
  const incomeByCat = new Map<
    string,
    { id: string; name: string; color: string; amount: number; count: number }
  >();

  // Prepare monthly buckets
  const monthlyMap = new Map<
    string,
    { monthKey: string; label: string; income: number; expense: number; net: number }
  >();
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const key = `${y}-${String(m).padStart(2, "0")}`;
    monthlyMap.set(key, {
      monthKey: key,
      label: formatShortMonthID(y, m),
      income: 0,
      expense: 0,
      net: 0,
    });
  }

  // Daily buckets for selected month
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dailyTrend = Array.from({ length: daysInMonth }, (_, idx) => ({
    day: String(idx + 1).padStart(2, "0"),
    income: 0,
    expense: 0,
  }));

  for (const tx of txs) {
    const txDate = new Date(tx.date);
    const key = `${txDate.getUTCFullYear()}-${String(txDate.getUTCMonth() + 1).padStart(
      2,
      "0"
    )}`;
    const bucket = monthlyMap.get(key);
    if (bucket) {
      if (tx.type === "INCOME") bucket.income += tx.amount;
      if (tx.type === "EXPENSE") bucket.expense += tx.amount;
      bucket.net = bucket.income - bucket.expense;
    }

    if (txDate >= currentStart && txDate <= currentEnd) {
      const dayIndex = txDate.getUTCDate() - 1;
      if (tx.type === "INCOME") {
        currentIncome += tx.amount;
        if (dailyTrend[dayIndex]) dailyTrend[dayIndex].income += tx.amount;
        const catId = tx.category?.id || "uncategorized-income";
        const existing = incomeByCat.get(catId) || {
          id: catId,
          name: tx.category?.name || "Tanpa Kategori",
          color: tx.category?.color || "#3b82f6",
          amount: 0,
          count: 0,
        };
        existing.amount += tx.amount;
        existing.count += 1;
        incomeByCat.set(catId, existing);
      } else if (tx.type === "EXPENSE") {
        currentExpense += tx.amount;
        if (dailyTrend[dayIndex]) dailyTrend[dayIndex].expense += tx.amount;
        const catId = tx.category?.id || "uncategorized-expense";
        const existing = expenseByCat.get(catId) || {
          id: catId,
          name: tx.category?.name || "Tanpa Kategori",
          color: tx.category?.color || "#64748b",
          amount: 0,
          count: 0,
        };
        existing.amount += tx.amount;
        existing.count += 1;
        expenseByCat.set(catId, existing);
      }
    } else if (txDate >= prevStart && txDate <= prevEnd) {
      if (tx.type === "INCOME") prevIncome += tx.amount;
      if (tx.type === "EXPENSE") prevExpense += tx.amount;
    }
  }

  const netCashflow = currentIncome - currentExpense;
  const savingsRate =
    currentIncome > 0 ? Math.round(((currentIncome - currentExpense) / currentIncome) * 100) : 0;

  const expenseBreakdown = Array.from(expenseByCat.values())
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({
      ...item,
      percentage:
        currentExpense > 0 ? Math.round((item.amount / currentExpense) * 1000) / 10 : 0,
    }));

  const incomeBreakdown = Array.from(incomeByCat.values())
    .sort((a, b) => b.amount - a.amount)
    .map((item) => ({
      ...item,
      percentage:
        currentIncome > 0 ? Math.round((item.amount / currentIncome) * 1000) / 10 : 0,
    }));

  const accountSummary = filteredAccounts.map((acc) => ({
    id: acc.id,
    name: acc.name,
    type: acc.type,
    category: acc.category,
    color: acc.color,
    balance: balanceMap.get(acc.id) ?? acc.initialBalance,
  }));

  return NextResponse.json({
    month: monthParam,
    summary: {
      totalBalance,
      personalBalance,
      sharedBalance,
      currentIncome,
      currentExpense,
      netCashflow,
      savingsRate,
      prevIncome,
      prevExpense,
      incomeChangePct:
        prevIncome > 0 ? Math.round(((currentIncome - prevIncome) / prevIncome) * 100) : null,
      expenseChangePct:
        prevExpense > 0
          ? Math.round(((currentExpense - prevExpense) / prevExpense) * 100)
          : null,
    },
    monthlySeries: Array.from(monthlyMap.values()),
    dailyTrend,
    expenseBreakdown,
    incomeBreakdown,
    accountSummary,
  });
}
