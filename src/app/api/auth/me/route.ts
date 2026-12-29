import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  getSessionUser,
  setSessionCookie,
} from "@/lib/auth";

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama tampilan minimal 2 karakter")
    .max(50, "Nama tampilan maksimal 50 karakter"),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        ...(parsed.data.avatarColor
          ? { avatarColor: parsed.data.avatarColor }
          : {}),
      },
      select: {
        id: true,
        name: true,
        username: true,
        avatarColor: true,
      },
    });

    const token = await createSessionToken({
      userId: updated.id,
      username: updated.username,
      name: updated.name,
    });
    await setSessionCookie(token);

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update profile error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui profil" },
      { status: 500 }
    );
  }
}
