import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { ensureDefaultCategories } from "./default-categories";
import { formatShortMonthID, getMonthDateRange } from "./format";
import type {
  AccountItem,
  AnalyticsResponse,
  CategoryItem,
  TransactionItem,
} from "@/types/finance";

export interface BootstrapPayload {
  month: string;
  accounts: AccountItem[];
  categories: CategoryItem[];
  transactions: TransactionItem[];
  analytics: AnalyticsResponse;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export async function loadBootstrapData(
  userId: string,
  monthParam?: string
): Promise<BootstrapPayload> {
  const validMonth =
    monthParam && /^\d{4}-\d{2}$/.test(monthParam)
      ? monthParam
      : getCurrentMonthKey();
  const [year, month] = validMonth.split("-").map(Number);

  // Batch 1: Accounts + Categories in parallel (no duplicate User or Account ID queries)
  const [rawAccounts, rawCategories] = await Promise.all([
    prisma.account.findMany({
      where: {
        OR: [{ ownerId: userId }, { members: { some: { userId } } }],
      },
      include: {
        owner: { select: { id: true, name: true, username: true, avatarColor: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, username: true, avatarColor: true } },
          },
          orderBy: { joinedAt: "asc" },
        },
        _count: { select: { transactions: true } },
      },
      orderBy: [{ type: "asc" }, { createdAt: "asc" }],
    }),
    ensureDefaultCategories().then(() =>
      prisma.category.findMany({
        where: {
          OR: [{ isDefault: true }, { userId }],
        },
        orderBy: [{ type: "asc" }, { isDefault: "desc" }, { name: "asc" }],
      })
    ),
  ]);

  const categories: CategoryItem[] = rawCategories.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    icon: c.icon,
    color: c.color,
    isDefault: c.isDefault,
    userId: c.userId,
  }));

  const accountIds = rawAccounts.map((a) => a.id);

  const { start: currentStart, end: currentEnd } = getMonthDateRange(year, month);
  const prevDate = new Date(Date.UTC(year, month - 2, 1));
  const { start: prevStart, end: prevEnd } = getMonthDateRange(
    prevDate.getUTCFullYear(),
    prevDate.getUTCMonth() + 1
  );
  const monthsCount = 6;
  const seriesStartDate = new Date(Date.UTC(year, month - monthsCount, 1, 0, 0, 0, 0));

  // Batch 2: Balances + Month Transactions + 6-Month Analytics Transactions in parallel
  const [outgoingAgg, incomingTransferAgg, rawMonthTxs, rawAnalyticsTxs] =
    accountIds.length === 0
      ? [[], [], [], []]
      : await Promise.all([
          prisma.transaction.groupBy({
            by: ["accountId", "type"],
            where: { accountId: { in: accountIds } },
            _sum: { amount: true },
          }),
          prisma.transaction.groupBy({
            by: ["toAccountId"],
            where: {
              type: "TRANSFER",
              toAccountId: { in: accountIds },
            },
            _sum: { amount: true },
          }),
          prisma.transaction.findMany({
            where: {
              date: { gte: currentStart, lte: currentEnd },
              OR: [
                { accountId: { in: accountIds } },
                { toAccountId: { in: accountIds } },
              ],
            },
            include: {
              account: {
                select: { id: true, name: true, type: true, color: true, category: true },
              },
              toAccount: {
                select: { id: true, name: true, type: true, color: true, category: true },
              },
              category: {
                select: { id: true, name: true, type: true, icon: true, color: true },
              },
              createdBy: {
                select: { id: true, name: true, username: true, avatarColor: true },
              },
            },
            orderBy: [{ date: "desc" }, { createdAt: "desc" }],
            take: 200,
          }),
          // Only the selected month needs daily and category detail.
          prisma.$queryRaw<Array<{
            date: Date;
            type: string;
            amount: number;
            count: number;
            categoryId: string | null;
            name: string | null;
            color: string | null;
          }>>`
            SELECT totals.*, c.name, c.color
            FROM (
              SELECT date_trunc(
                       CASE WHEN "date" >= (${currentStart}::timestamptz AT TIME ZONE 'UTC') THEN 'day' ELSE 'month' END,
                       "date"
                     ) AS "date",
                     "type",
                     CASE WHEN "date" >= (${currentStart}::timestamptz AT TIME ZONE 'UTC') THEN "categoryId" END AS "categoryId",
                     SUM(amount) AS amount, COUNT(*)::int AS count,
                     MIN("date") AS first_seen
              FROM "Transaction"
              WHERE "accountId" IN (${Prisma.join(accountIds)})
                AND "type" IN ('INCOME', 'EXPENSE')
                AND "date" BETWEEN (${seriesStartDate}::timestamptz AT TIME ZONE 'UTC') AND (${currentEnd}::timestamptz AT TIME ZONE 'UTC')
              GROUP BY 1, 2, 3
            ) totals
            LEFT JOIN "Category" c ON c.id = totals."categoryId"
            ORDER BY totals.first_seen
          `,
        ]);

  // Compute balances once (shared between accounts & analytics)
  const balanceMap = new Map<string, number>();
  for (const acc of rawAccounts) {
    balanceMap.set(acc.id, acc.initialBalance);
  }
  for (const row of outgoingAgg) {
    const current = balanceMap.get(row.accountId) ?? 0;
    const sum = row._sum.amount ?? 0;
    if (row.type === "INCOME") {
      balanceMap.set(row.accountId, current + sum);
    } else if (row.type === "EXPENSE" || row.type === "TRANSFER") {
      balanceMap.set(row.accountId, current - sum);
    }
  }
  for (const row of incomingTransferAgg) {
    if (!row.toAccountId) continue;
    const current = balanceMap.get(row.toAccountId) ?? 0;
    const sum = row._sum.amount ?? 0;
    balanceMap.set(row.toAccountId, current + sum);
  }

  const accounts: AccountItem[] = rawAccounts.map((acc) => {
    const isOwner = acc.ownerId === userId;
    const membership = acc.members.find((m) => m.userId === userId);
    const userRole = isOwner ? "OWNER" : membership?.role ?? "VIEWER";
    return {
      id: acc.id,
      name: acc.name,
      type: acc.type,
      category: acc.category,
      initialBalance: acc.initialBalance,
      currentBalance: balanceMap.get(acc.id) ?? acc.initialBalance,
      currency: acc.currency,
      color: acc.color,
      icon: acc.icon,
      description: acc.description,
      inviteCode: acc.inviteCode,
      ownerId: acc.ownerId,
      owner: acc.owner,
      members: acc.members.map((m) => ({
        id: m.id,
        accountId: m.accountId,
        userId: m.userId,
        role: m.role,
        joinedAt: m.joinedAt.toISOString(),
        user: m.user,
      })),
      userRole,
      isOwner,
      canEdit: userRole === "OWNER" || userRole === "EDITOR",
      _count: acc._count,
    };
  });

  const transactions: TransactionItem[] = rawMonthTxs.map((tx) => ({
    id: tx.id,
    type: tx.type,
    amount: tx.amount,
    date: tx.date.toISOString(),
    description: tx.description,
    notes: tx.notes,
    accountId: tx.accountId,
    toAccountId: tx.toAccountId,
    categoryId: tx.categoryId,
    createdById: tx.createdById,
    account: tx.account,
    toAccount: tx.toAccount,
    category: tx.category,
    createdBy: tx.createdBy,
  }));

  // Build analytics response
  const totalBalance = accounts.reduce((sum, a) => sum + a.currentBalance, 0);
  const personalBalance = accounts
    .filter((a) => a.type === "PERSONAL")
    .reduce((sum, a) => sum + a.currentBalance, 0);
  const sharedBalance = accounts
    .filter((a) => a.type === "SHARED")
    .reduce((sum, a) => sum + a.currentBalance, 0);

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

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dailyTrend = Array.from({ length: daysInMonth }, (_, idx) => ({
    day: String(idx + 1).padStart(2, "0"),
    income: 0,
    expense: 0,
  }));

  for (const tx of rawAnalyticsTxs) {
    const txDate = tx.date;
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
        const catId = tx.categoryId || "uncategorized-income";
        const existing = incomeByCat.get(catId) || {
          id: catId,
          name: tx.name || "Tanpa Kategori",
          color: tx.color || "#3b82f6",
          amount: 0,
          count: 0,
        };
        existing.amount += tx.amount;
        existing.count += tx.count;
        incomeByCat.set(catId, existing);
      } else if (tx.type === "EXPENSE") {
        currentExpense += tx.amount;
        if (dailyTrend[dayIndex]) dailyTrend[dayIndex].expense += tx.amount;
        const catId = tx.categoryId || "uncategorized-expense";
        const existing = expenseByCat.get(catId) || {
          id: catId,
          name: tx.name || "Tanpa Kategori",
          color: tx.color || "#64748b",
          amount: 0,
          count: 0,
        };
        existing.amount += tx.amount;
        existing.count += tx.count;
        expenseByCat.set(catId, existing);
      }
    } else if (txDate >= prevStart && txDate <= prevEnd) {
      if (tx.type === "INCOME") prevIncome += tx.amount;
      if (tx.type === "EXPENSE") prevExpense += tx.amount;
    }
  }

  const netCashflow = currentIncome - currentExpense;
  const savingsRate =
    currentIncome > 0
      ? Math.round(((currentIncome - currentExpense) / currentIncome) * 100)
      : 0;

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

  const analytics: AnalyticsResponse = {
    month: validMonth,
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
    accountSummary: accounts.map((acc) => ({
      id: acc.id,
      name: acc.name,
      type: acc.type,
      category: acc.category,
      color: acc.color,
      balance: acc.currentBalance,
    })),
  };

  return {
    month: validMonth,
    accounts,
    categories,
    transactions,
    analytics,
  };
}
