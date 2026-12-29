import { prisma } from "./prisma";

export async function getUserAccessibleAccountIds(userId: string): Promise<string[]> {
  const accounts = await prisma.account.findMany({
    where: {
      OR: [
        { ownerId: userId },
        { members: { some: { userId } } },
      ],
    },
    select: { id: true },
  });
  return accounts.map((a) => a.id);
}

export async function getAccountWithAccess(accountId: string, userId: string) {
  const account = await prisma.account.findFirst({
    where: {
      id: accountId,
      OR: [
        { ownerId: userId },
        { members: { some: { userId } } },
      ],
    },
    include: {
      owner: { select: { id: true, name: true, username: true, avatarColor: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, username: true, avatarColor: true } },
        },
      },
    },
  });

  if (!account) return null;

  const isOwner = account.ownerId === userId;
  const membership = account.members.find((m) => m.userId === userId);
  const role = isOwner ? "OWNER" : membership?.role || "VIEWER";

  return {
    ...account,
    userRole: role,
    canEdit: role === "OWNER" || role === "EDITOR",
    isOwner,
  };
}

export async function computeAccountBalances(accountIds: string[]) {
  if (accountIds.length === 0) return new Map<string, number>();

  const [accounts, outgoingAgg, incomingTransferAgg] = await Promise.all([
    prisma.account.findMany({
      where: { id: { in: accountIds } },
      select: { id: true, initialBalance: true },
    }),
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
  ]);

  const balanceMap = new Map<string, number>();
  for (const acc of accounts) {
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

  return balanceMap;
}
