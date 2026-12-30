import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth";
import { FinanceApp } from "@/components/FinanceApp";
import { AppSkeleton } from "@/components/AppSkeleton";

export const dynamic = "force-dynamic";

async function AuthenticatedApp() {
  const user = await getSessionUser();
  return <FinanceApp initialUser={user} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<AppSkeleton fullShell={true} />}>
      <AuthenticatedApp />
    </Suspense>
  );
}
