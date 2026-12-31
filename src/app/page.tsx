import { Suspense } from "react";
import { getSessionUser } from "@/lib/auth";
import { loadBootstrapData } from "@/lib/bootstrap-data";
import { FinanceApp } from "@/components/FinanceApp";
import { AppSkeleton } from "@/components/AppSkeleton";

export const dynamic = "force-dynamic";

async function AuthenticatedApp() {
  const user = await getSessionUser();
  if (!user) {
    return <FinanceApp initialUser={null} initialData={null} />;
  }

  const initialData = await loadBootstrapData(user.id);
  const safeUser = {
    id: user.id,
    name: user.name,
    username: user.username,
    avatarColor: user.avatarColor,
  };

  return <FinanceApp initialUser={safeUser} initialData={initialData} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<AppSkeleton fullShell={true} />}>
      <AuthenticatedApp />
    </Suspense>
  );
}
