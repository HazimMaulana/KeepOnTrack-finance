import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getAccountWithAccess } from "@/lib/account-helpers";
import { generateInviteCode } from "@/lib/format";

const updateAccountSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  type: z.enum(["PERSONAL", "SHARED"]).optional(),
  category: z
    .enum(["CASH", "BANK", "EWALLET", "SAVINGS", "INVESTMENT", "JOINT_FUND"])
    .optional(),
  initialBalance: z.coerce.number().min(-1e12).max(1e12).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  icon: z.string().min(1).max(30).optional(),
  description: z.string().trim().max(200).optional().nullable(),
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
  const existing = await getAccountWithAccess(id, user.id);
  if (!existing) {
    return NextResponse.json({ error: "Rekening tidak ditemukan" }, { status: 404 });
  }
  if (!existing.isOwner) {
    return NextResponse.json(
      { error: "Hanya pemilik rekening yang dapat mengubah pengaturan rekening" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = updateAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const becomingShared = data.type === "SHARED" && !existing.inviteCode;

  const updated = await prisma.account.update({
    where: { id },
    data: {
      ...data,
      ...(becomingShared ? { inviteCode: generateInviteCode() } : {}),
    },
  });

  if (becomingShared) {
    await prisma.accountMember.upsert({
      where: { accountId_userId: { accountId: id, userId: user.id } },
      create: { accountId: id, userId: user.id, role: "OWNER" },
      update: { role: "OWNER" },
    });
  }

  return NextResponse.json({ account: updated });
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
  const existing = await getAccountWithAccess(id, user.id);
  if (!existing) {
    return NextResponse.json({ error: "Rekening tidak ditemukan" }, { status: 404 });
  }
  if (!existing.isOwner) {
    return NextResponse.json(
      { error: "Hanya pemilik rekening yang dapat menghapus rekening" },
      { status: 403 }
    );
  }

  await prisma.account.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
