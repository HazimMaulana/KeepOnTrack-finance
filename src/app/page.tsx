import { getSessionUser } from "@/lib/auth";
import { FinanceApp } from "@/components/FinanceApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionUser();
  return <FinanceApp initialUser={user} />;
}
