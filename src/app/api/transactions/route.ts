import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import {
  getAccountWithAccess,
  getUserAccessibleAccountIds,
} from "@/lib/account-helpers";
import { getMonthDateRange } from "@/lib/format";

const createTxSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0").max(1e12),
  date: z.string().min(1, "Tanggal wajib diisi"),
  description: z.string().trim().min(1, "Deskripsi wajib diisi").max(160),
  notes: z.string().trim().max(400).optional().nullable(),
  accountId: z.string().min(1, "Rekening wajib dipilih"),
  toAccountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accessibleIds = await getUserAccessibleAccountIds(user.id);
  if (accessibleIds.length === 0) {
    return NextResponse.json({ transactions: [], total: 0 });
  }

  const { searchParams } = new URL(req.url);
  const accountId = searchParams.get("accountId");
  const accountType = searchParams.get("accountType"); // PERSONAL | SHARED
  const type = searchParams.get("type"); // INCOME | EXPENSE | TRANSFER
  const categoryId = searchParams.get("categoryId");
  const search = searchParams.get("search")?.trim();
  const monthParam = searchParams.get("month"); // YYYY-MM
  const limit = Math.min(Number(searchParams.get("limit") || 100), 500);

  let targetAccountIds = accessibleIds;
  if (accountId && accountId !== "ALL") {
    if (!accessibleIds.includes(accountId)) {
      return NextResponse.json({ error: "Akses rekening ditolak" }, { status: 403 });
    }
    targetAccountIds = [accountId];
  } else if (accountType === "PERSONAL" || accountType === "SHARED") {
    const filtered = await prisma.account.findMany({
      where: { id: { in: accessibleIds }, type: accountType },
      select: { id: true },
    });
    targetAccountIds = filtered.map((a) => a.id);
  }

  let dateFilter: { gte?: Date; lte?: Date } | undefined;
  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split("-").map(Number);
    const { start, end } = getMonthDateRange(y, m);
    dateFilter = { gte: start, lte: end };
  }

  const where = {
    AND: [
      {
        OR: [
          { accountId: { in: targetAccountIds } },
          { toAccountId: { in: targetAccountIds } },
        ],
      },
      ...(type && ["INCOME", "EXPENSE", "TRANSFER"].includes(type) ? [{ type }] : []),
      ...(categoryId && categoryId !== "ALL" ? [{ categoryId }] : []),
      ...(dateFilter ? [{ date: dateFilter }] : []),
      ...(search
        ? [
            {
              OR: [
                { description: { contains: search, mode: "insensitive" as const } },
                { notes: { contains: search, mode: "insensitive" as const } },
              ],
            },
          ]
        : []),
    ],
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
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
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return NextResponse.json({ transactions, total });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createTxSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data transaksi tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const sourceAcc = await getAccountWithAccess(data.accountId, user.id);
    if (!sourceAcc) {
      return NextResponse.json({ error: "Rekening tidak ditemukan" }, { status: 404 });
    }
    if (!sourceAcc.canEdit) {
      return NextResponse.json(
        { error: "Peran Anda pada rekening ini hanya dapat melihat (Viewer)" },
        { status: 403 }
      );
    }

    if (data.type === "TRANSFER") {
      if (!data.toAccountId) {
        return NextResponse.json(
          { error: "Rekening tujuan wajib dipilih untuk transfer" },
          { status: 400 }
        );
      }
      if (data.toAccountId === data.accountId) {
        return NextResponse.json(
          { error: "Rekening tujuan harus berbeda dari rekening asal" },
          { status: 400 }
        );
      }
      const destAcc = await getAccountWithAccess(data.toAccountId, user.id);
      if (!destAcc) {
        return NextResponse.json(
          { error: "Rekening tujuan tidak ditemukan" },
          { status: 404 }
        );
      }
    }

    const parsedDate = new Date(data.date);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Format tanggal tidak valid" }, { status: 400 });
    }

    const tx = await prisma.transaction.create({
      data: {
        type: data.type,
        amount: data.amount,
        date: parsedDate,
        description: data.description,
        notes: data.notes || null,
        accountId: data.accountId,
        toAccountId: data.type === "TRANSFER" ? data.toAccountId : null,
        categoryId: data.type === "TRANSFER" ? null : data.categoryId || null,
        createdById: user.id,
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
    });

    return NextResponse.json({ transaction: tx }, { status: 201 });
  } catch (err) {
    console.error("Create transaction error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi" },
      { status: 500 }
    );
  }
}
