import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getAccountWithAccess } from "@/lib/account-helpers";

const addMemberSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi").toLowerCase(),
  role: z.enum(["EDITOR", "VIEWER"]).default("EDITOR"),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const account = await getAccountWithAccess(id, user.id);
  if (!account) {
    return NextResponse.json({ error: "Rekening tidak ditemukan" }, { status: 404 });
  }
  if (account.type !== "SHARED") {
    return NextResponse.json(
      { error: "Hanya rekening bersama yang dapat memiliki anggota" },
      { status: 400 }
    );
  }
  if (!account.isOwner) {
    return NextResponse.json(
      { error: "Hanya pemilik rekening yang dapat mengundang anggota" },
      { status: 403 }
    );
  }

  const body = await req.json();
  const parsed = addMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data tidak valid" },
      { status: 400 }
    );
  }

  const targetUser = await prisma.user.findUnique({
    where: { username: parsed.data.username },
  });
  if (!targetUser) {
    return NextResponse.json(
      { error: "Pengguna dengan username tersebut belum terdaftar di aplikasi" },
      { status: 404 }
    );
  }
  if (targetUser.id === account.ownerId) {
    return NextResponse.json(
      { error: "Pengguna tersebut adalah pemilik rekening ini" },
      { status: 400 }
    );
  }

  const member = await prisma.accountMember.upsert({
    where: {
      accountId_userId: { accountId: id, userId: targetUser.id },
    },
    create: {
      accountId: id,
      userId: targetUser.id,
      role: parsed.data.role,
    },
    update: {
      role: parsed.data.role,
    },
    include: {
      user: { select: { id: true, name: true, username: true, avatarColor: true } },
    },
  });

  return NextResponse.json({ member }, { status: 201 });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const memberUserId = searchParams.get("userId");

  if (!memberUserId) {
    return NextResponse.json({ error: "userId diperlukan" }, { status: 400 });
  }

  const account = await getAccountWithAccess(id, user.id);
  if (!account) {
    return NextResponse.json({ error: "Rekening tidak ditemukan" }, { status: 404 });
  }

  const isSelfLeave = memberUserId === user.id && !account.isOwner;
  if (!account.isOwner && !isSelfLeave) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin menghapus anggota ini" },
      { status: 403 }
    );
  }
  if (memberUserId === account.ownerId) {
    return NextResponse.json(
      { error: "Pemilik rekening tidak dapat dihapus" },
      { status: 400 }
    );
  }

  await prisma.accountMember.deleteMany({
    where: { accountId: id, userId: memberUserId },
  });

  return NextResponse.json({ ok: true });
}
