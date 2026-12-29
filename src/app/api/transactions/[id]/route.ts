import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getAccountWithAccess } from "@/lib/account-helpers";

const updateTxSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]).optional(),
  amount: z.coerce.number().positive().max(1e12).optional(),
  date: z.string().optional(),
  description: z.string().trim().min(1).max(160).optional(),
  notes: z.string().trim().max(400).optional().nullable(),
  accountId: z.string().optional(),
  toAccountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
  }

  const acc = await getAccountWithAccess(existing.accountId, user.id);
  if (!acc || !acc.canEdit) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin mengubah transaksi ini" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = updateTxSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const nextType = data.type ?? existing.type;

  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      ...(data.type ? { type: data.type } : {}),
      ...(data.amount !== undefined ? { amount: data.amount } : {}),
      ...(data.date ? { date: new Date(data.date) } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
      ...(data.accountId ? { accountId: data.accountId } : {}),
      toAccountId:
        nextType === "TRANSFER"
          ? data.toAccountId !== undefined
            ? data.toAccountId
            : existing.toAccountId
          : null,
      categoryId:
        nextType === "TRANSFER"
          ? null
          : data.categoryId !== undefined
          ? data.categoryId
          : existing.categoryId,
    },
    include: {
      account: { select: { id: true, name: true, type: true, color: true, category: true } },
      toAccount: { select: { id: true, name: true, type: true, color: true, category: true } },
      category: { select: { id: true, name: true, type: true, icon: true, color: true } },
      createdBy: { select: { id: true, name: true, username: true, avatarColor: true } },
    },
  });

  return NextResponse.json({ transaction: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.transaction.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Transaksi tidak ditemukan" }, { status: 404 });
  }

  const acc = await getAccountWithAccess(existing.accountId, user.id);
  if (!acc || !acc.canEdit) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin menghapus transaksi ini" },
      { status: 403 }
    );
  }

  await prisma.transaction.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
