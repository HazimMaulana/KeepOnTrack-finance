import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { ensureDefaultCategories } from "@/lib/default-categories";
import { ensureSeededUsers } from "@/lib/seed-users";

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .max(30, "Username maksimal 30 karakter")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh huruf, angka, titik, garis bawah, atau strip"
    )
    .toLowerCase(),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(100),
});

export async function POST(req: Request) {
  try {
    await ensureSeededUsers();

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data tidak valid" },
        { status: 400 }
      );
    }

    const { username, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      return NextResponse.json(
        { error: "Username sudah digunakan. Silakan pilih username lain." },
        { status: 409 }
      );
    }

    await ensureDefaultCategories();

    const passwordHash = await bcrypt.hash(password, 10);
    const colors = ["#0B1F4B", "#1D4ED8", "#0284C7", "#0369A1", "#0F766E"];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const user = await prisma.user.create({
      data: {
        name: username,
        username,
        passwordHash,
        avatarColor,
        ownedAccounts: {
          create: {
            name: "Dompet Utama",
            type: "PERSONAL",
            category: "CASH",
            initialBalance: 0,
            color: "#1D4ED8",
            icon: "wallet",
            description: "Rekening pencatatan pribadi utama",
          },
        },
      },
      select: {
        id: true,
        name: true,
        username: true,
        avatarColor: true,
      },
    });

    const token = await createSessionToken({
      userId: user.id,
      username: user.username,
      name: user.name,
    });
    await setSessionCookie(token);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftar" },
      { status: 500 }
    );
  }
}
