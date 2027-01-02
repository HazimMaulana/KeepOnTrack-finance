import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { loadBootstrapData } from "@/lib/bootstrap-data";

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month") || undefined;

  const data = await loadBootstrapData(user.id, month);
  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      avatarColor: user.avatarColor,
    },
    ...data,
  });
}
