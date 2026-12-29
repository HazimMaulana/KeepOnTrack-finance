import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { ensureDefaultCategories } from "@/lib/default-categories";

const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(50),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().min(1).max(30).default("tag"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
});

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureDefaultCategories();

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");

  const categories = await prisma.category.findMany({
    where: {
      OR: [{ isDefault: true }, { userId: user.id }],
      ...(type === "INCOME" || type === "EXPENSE" ? { type } : {}),
    },
    orderBy: [{ type: "asc" }, { isDefault: "desc" }, { name: "asc" }],
  });

  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createCategorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data kategori tidak valid" },
      { status: 400 }
    );
  }

  const category = await prisma.category.create({
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      icon: parsed.data.icon,
      color: parsed.data.color,
      isDefault: false,
      userId: user.id,
    },
  });

  return NextResponse.json({ category }, { status: 201 });
}
