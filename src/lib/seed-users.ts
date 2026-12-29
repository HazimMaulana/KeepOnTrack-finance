import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { ensureDefaultCategories } from "./default-categories";

let seededPromise: Promise<void> | null = null;

async function runSeedUsers() {
  const configs = [
    {
      username: process.env.DEFAULT_USER_1_USERNAME?.trim().toLowerCase(),
      password: process.env.DEFAULT_USER_1_PASSWORD,
      name: process.env.DEFAULT_USER_1_NAME?.trim(),
      avatarColor: "#0B1F4B",
    },
    {
      username: process.env.DEFAULT_USER_2_USERNAME?.trim().toLowerCase(),
      password: process.env.DEFAULT_USER_2_PASSWORD,
      name: process.env.DEFAULT_USER_2_NAME?.trim(),
      avatarColor: "#1D4ED8",
    },
  ].filter(
    (c): c is { username: string; password: string; name: string | undefined; avatarColor: string } =>
      Boolean(c.username && c.password && c.password.length >= 6)
  );

  if (configs.length === 0) return;

  await ensureDefaultCategories();

  for (const cfg of configs) {
    const existing = await prisma.user.findUnique({
      where: { username: cfg.username },
      select: { id: true },
    });

    if (!existing) {
      const passwordHash = await bcrypt.hash(cfg.password, 10);
      await prisma.user.create({
        data: {
          username: cfg.username,
          name: cfg.name || cfg.username,
          passwordHash,
          avatarColor: cfg.avatarColor,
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
      });
    }
  }
}

export async function ensureSeededUsers() {
  if (!seededPromise) {
    seededPromise = runSeedUsers().catch((err) => {
      seededPromise = null;
      console.error("Failed to seed default users:", err);
    });
  }
  await seededPromise;
}
