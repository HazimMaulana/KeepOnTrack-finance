import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { computeAccountBalances } from "@/lib/account-helpers";
import { generateInviteCode } from "@/lib/format";

const createAccountSchema = z.object({
  name: z.string().trim().min(1, "Nama rekening wajib diisi").max(60),
  type: z.enum(["PERSONAL", "SHARED"]).default("PERSONAL"),
  category: z
    .enum(["CASH", "BANK", "EWALLET", "SAVINGS", "INVESTMENT", "JOINT_FUND"])
    .default("CASH"),
  initialBalance: z.coerce.number().min(-1e12).max(1e12).default(0),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
  icon: z.string().min(1).max(30).default("wallet"),
  description: z.string().trim().max(200).optional().nullable(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accounts = await prisma.account.findMany({
    where: {
      OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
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
  });

  const balanceMap = await computeAccountBalances(accounts.map((a) => a.id));

  const enriched = accounts.map((acc) => {
    const isOwner = acc.ownerId === user.id;
    const membership = acc.members.find((m) => m.userId === user.id);
    const userRole = isOwner ? "OWNER" : membership?.role ?? "VIEWER";
    return {
      ...acc,
      currentBalance: balanceMap.get(acc.id) ?? acc.initialBalance,
      userRole,
      isOwner,
      canEdit: userRole === "OWNER" || userRole === "EDITOR",
    };
  });

  return NextResponse.json({ accounts: enriched });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data rekening tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const isShared = data.type === "SHARED";
    const inviteCode = isShared ? generateInviteCode() : null;

    const account = await prisma.account.create({
      data: {
        name: data.name,
        type: data.type,
        category: data.category,
        initialBalance: data.initialBalance,
        color: data.color,
        icon: data.icon,
        description: data.description || null,
        inviteCode,
        ownerId: user.id,
        ...(isShared
          ? {
              members: {
                create: { userId: user.id, role: "OWNER" },
              },
            }
          : {}),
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

    return NextResponse.json(
      {
        account: {
          ...account,
          currentBalance: account.initialBalance,
          userRole: "OWNER",
          isOwner: true,
          canEdit: true,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create account error:", err);
    return NextResponse.json(
      { error: "Gagal membuat rekening" },
      { status: 500 }
    );
  }
}
