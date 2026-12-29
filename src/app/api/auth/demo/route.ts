import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { ensureDefaultCategories } from "@/lib/default-categories";
import { generateInviteCode } from "@/lib/format";

export async function POST() {
  try {
    await ensureDefaultCategories();

    const demoEmail = "demo@keepontrack.id";
    let demoUser = await prisma.user.findUnique({ where: { email: demoEmail } });

    if (!demoUser) {
      const passwordHash = await bcrypt.hash("demo1234", 10);
      demoUser = await prisma.user.create({
        data: {
          name: "Budi Santoso",
          email: demoEmail,
          passwordHash,
          avatarColor: "#1d4ed8",
        },
      });

      const partnerEmail = "sari@keepontrack.id";
      let partnerUser = await prisma.user.findUnique({
        where: { email: partnerEmail },
      });
      if (!partnerUser) {
        partnerUser = await prisma.user.create({
          data: {
            name: "Sari Wulandari",
            email: partnerEmail,
            passwordHash,
            avatarColor: "#0284c7",
          },
        });
      }

      const personalCash = await prisma.account.create({
        data: {
          name: "GoPay Harian",
          type: "PERSONAL",
          category: "EWALLET",
          initialBalance: 1500000,
          color: "#00AED6",
          icon: "gopay",
          description: "E-wallet untuk makan siang, transportasi, dan belanja harian",
          ownerId: demoUser.id,
        },
      });

      const personalBank = await prisma.account.create({
        data: {
          name: "BCA Utama",
          type: "PERSONAL",
          category: "BANK",
          initialBalance: 12500000,
          color: "#00529C",
          icon: "bca",
          description: "Pencatatan rekening gaji dan tabungan pribadi",
          ownerId: demoUser.id,
        },
      });

      const sharedFamily = await prisma.account.create({
        data: {
          name: "Mandiri Kas Keluarga",
          type: "SHARED",
          category: "JOINT_FUND",
          initialBalance: 6000000,
          color: "#003D79",
          icon: "mandiri",
          description: "Anggaran rumah tangga bersama Budi & Sari",
          inviteCode: generateInviteCode(),
          ownerId: demoUser.id,
          members: {
            create: [
              { userId: demoUser.id, role: "OWNER" },
              { userId: partnerUser.id, role: "EDITOR" },
            ],
          },
        },
      });

      const categories = await prisma.category.findMany({
        where: { isDefault: true },
      });
      const catByName = new Map(categories.map((c) => [c.name, c.id]));

      const now = new Date();
      const makeDate = (monthsAgo: number, day: number) => {
        const d = new Date(
          Date.UTC(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(day, 28), 10, 0, 0)
        );
        return d;
      };

      const sampleTxs: Array<{
        type: "INCOME" | "EXPENSE" | "TRANSFER";
        amount: number;
        date: Date;
        description: string;
        accountId: string;
        toAccountId?: string;
        categoryName?: string;
        createdById: string;
      }> = [];

      for (let m = 2; m >= 0; m--) {
        sampleTxs.push(
          {
            type: "INCOME",
            amount: 11500000,
            date: makeDate(m, 1),
            description: "Gaji Bulanan",
            accountId: personalBank.id,
            categoryName: "Gaji & Upah",
            createdById: demoUser.id,
          },
          {
            type: "INCOME",
            amount: 2250000 + m * 250000,
            date: makeDate(m, 12),
            description: "Proyek Desain Freelance",
            accountId: personalBank.id,
            categoryName: "Freelance & Proyek",
            createdById: demoUser.id,
          },
          {
            type: "INCOME",
            amount: 4500000,
            date: makeDate(m, 2),
            description: "Setoran Bulanan Sari",
            accountId: sharedFamily.id,
            categoryName: "Gaji & Upah",
            createdById: partnerUser.id,
          },
          {
            type: "TRANSFER",
            amount: 4500000,
            date: makeDate(m, 2),
            description: "Setoran Kas Keluarga dari Budi",
            accountId: personalBank.id,
            toAccountId: sharedFamily.id,
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 2400000,
            date: makeDate(m, 4),
            description: "Belanja Bulanan Supermarket",
            accountId: sharedFamily.id,
            categoryName: "Belanja Harian",
            createdById: partnerUser.id,
          },
          {
            type: "EXPENSE",
            amount: 1350000,
            date: makeDate(m, 6),
            description: "Listrik, Air & Internet Rumah",
            accountId: sharedFamily.id,
            categoryName: "Tagihan & Utilitas",
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 1850000,
            date: makeDate(m, 8),
            description: "Makan Siang & Kopi",
            accountId: personalCash.id,
            categoryName: "Makanan & Minuman",
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 950000,
            date: makeDate(m, 10),
            description: "BBM & Transportasi Harian",
            accountId: personalCash.id,
            categoryName: "Transportasi & BBM",
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 650000,
            date: makeDate(m, 14),
            description: "Langganan Streaming & Hiburan",
            accountId: personalBank.id,
            categoryName: "Hiburan & Langganan",
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 1200000,
            date: makeDate(m, 17),
            description: "Kebutuhan Rumah & Keluarga",
            accountId: sharedFamily.id,
            categoryName: "Keluarga & Anak",
            createdById: partnerUser.id,
          },
          {
            type: "EXPENSE",
            amount: 550000,
            date: makeDate(m, 20),
            description: "Vitamin & Kesehatan",
            accountId: sharedFamily.id,
            categoryName: "Kesehatan & Obat",
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 750000,
            date: makeDate(m, 22),
            description: "Donasi & Zakat Bulanan",
            accountId: personalBank.id,
            categoryName: "Donasi & Zakat",
            createdById: demoUser.id,
          },
          {
            type: "EXPENSE",
            amount: 1500000,
            date: makeDate(m, 25),
            description: "Alokasi Reksa Dana",
            accountId: personalBank.id,
            categoryName: "Tabungan & Investasi",
            createdById: demoUser.id,
          }
        );
      }

      await prisma.transaction.createMany({
        data: sampleTxs.map((tx) => ({
          type: tx.type,
          amount: tx.amount,
          date: tx.date,
          description: tx.description,
          accountId: tx.accountId,
          toAccountId: tx.toAccountId ?? null,
          categoryId: tx.categoryName ? catByName.get(tx.categoryName) ?? null : null,
          createdById: tx.createdById,
        })),
      });
    }

    const token = await createSessionToken({
      userId: demoUser.id,
      email: demoUser.email,
      name: demoUser.name,
    });
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        avatarColor: demoUser.avatarColor,
      },
    });
  } catch (err) {
    console.error("Demo login error:", err);
    return NextResponse.json(
      { error: "Gagal menyiapkan akun demo" },
      { status: 500 }
    );
  }
}
