import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const joinSchema = z.object({
  inviteCode: z.string().trim().min(4, "Kode undangan tidak valid").toUpperCase(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Kode tidak valid" },
      { status: 400 }
    );
  }

  const account = await prisma.account.findUnique({
    where: { inviteCode: parsed.data.inviteCode },
  });

  if (!account || account.type !== "SHARED") {
    return NextResponse.json(
      { error: "Kode undangan tidak ditemukan atau sudah tidak berlaku" },
      { status: 404 }
    );
  }

  if (account.ownerId === user.id) {
    return NextResponse.json(
      { error: "Anda sudah menjadi pemilik rekening ini" },
      { status: 400 }
    );
  }

  await prisma.accountMember.upsert({
    where: {
      accountId_userId: { accountId: account.id, userId: user.id },
    },
    create: {
      accountId: account.id,
      userId: user.id,
      role: "EDITOR",
    },
    update: {},
  });

  return NextResponse.json({ accountId: account.id, accountName: account.name });
}
