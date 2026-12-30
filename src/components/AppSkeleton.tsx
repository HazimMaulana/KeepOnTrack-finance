export function AppSkeleton({ fullShell = false }: { fullShell?: boolean }) {
  const content = (
    <div className="space-y-6 animate-pulse">
      {/* Hero + KPI Row Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl bg-gradient-to-br from-[#0B1F4B]/90 via-[#173B8F]/85 to-[#1D4ED8]/85 p-6 sm:p-7 h-[228px] flex flex-col justify-between">
          <div className="space-y-3">
            <div className="h-3 w-36 rounded-md bg-white/20" />
            <div className="flex items-center justify-between gap-4">
              <div className="h-9 w-56 rounded-lg bg-white/25" />
              <div className="h-10 w-10 rounded-full bg-white/20" />
            </div>
            <div className="h-3 w-48 rounded-md bg-white/15" />
          </div>
          <div className="space-y-2.5 pt-3 border-t border-white/15">
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 rounded-xl bg-white/15" />
              <div className="h-16 rounded-xl bg-white/15" />
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/20" />
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 h-[106px] flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-xl bg-slate-100" />
            </div>
            <div className="h-6 w-36 rounded bg-slate-200" />
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 h-[106px] flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <div className="h-3 w-28 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-xl bg-slate-100" />
            </div>
            <div className="h-6 w-36 rounded bg-slate-200" />
          </div>
        </div>
      </div>

      {/* Chart + Accounts Row Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between">
            <div className="space-y-1.5">
              <div className="h-4 w-40 rounded bg-slate-200" />
              <div className="h-3 w-52 rounded bg-slate-100" />
            </div>
            <div className="h-4 w-16 rounded bg-slate-100" />
          </div>
          <div className="h-52 rounded-xl bg-slate-100/80" />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="h-4 w-32 rounded bg-slate-200 mb-4" />
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 rounded-xl border border-slate-100 bg-slate-50/80 p-3 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-slate-200" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-24 rounded bg-slate-200" />
                  <div className="h-2.5 w-16 rounded bg-slate-100" />
                </div>
              </div>
              <div className="h-4 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (!fullShell) return content;

  return (
    <div className="min-h-screen bg-[#f8fafc] swiss-grid flex flex-col lg:flex-row">
      {/* Desktop Sidebar Skeleton */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 p-4 space-y-4">
        <div className="h-8 w-36 rounded-lg bg-slate-200 animate-pulse" />
        <div className="h-9 w-full rounded-lg bg-blue-100 animate-pulse" />
        <div className="space-y-2 pt-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-9 w-full rounded-lg bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      </aside>

      <div className="flex-1 lg:pl-60 flex flex-col min-h-screen pb-24 lg:pb-10">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
          <div className="h-7 w-32 rounded-lg bg-slate-200 animate-pulse" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-8 w-8 rounded-lg bg-slate-200 animate-pulse lg:hidden" />
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6">
          {content}
        </main>
      </div>

      {/* Mobile Bottom Nav Skeleton */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-3 pt-2.5 pb-4 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <div className="h-5 w-5 rounded-md bg-slate-200 animate-pulse" />
            <div className="h-2.5 w-10 rounded bg-slate-100 animate-pulse" />
          </div>
        ))}
      </nav>
    </div>
  );
}
