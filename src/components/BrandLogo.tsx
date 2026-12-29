export function BrandMark({
  className = "h-8 w-8",
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const sky = inverted ? "#93C5FD" : "#60A5FA";
  const cobalt = inverted ? "#FFFFFF" : "#1D4ED8";
  const navy = inverted ? "#BFDBFE" : "#0B1F4B";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      fill="none"
      className={className}
      aria-label="KeepOnTrack Logo"
    >
      {/* Top-left diagonal chamfered strip (Sky Blue) */}
      <path d="M16 48L48 16H68V28L28 68H16V48Z" fill={sky} />
      {/* Center diagonal chamfered strip (Royal Cobalt) */}
      <path d="M30 74L74 30H90V46L46 90H30V74Z" fill={cobalt} />
      {/* Bottom-right diagonal chamfered strip (Deep Navy) */}
      <path d="M52 92L92 52H104V72L72 104H52V92Z" fill={navy} />
    </svg>
  );
}

export function BrandLogo({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <BrandMark className="h-8 w-8 shrink-0" />
      {!compact && (
        <div className="leading-none">
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#0B1F4B] block">
            KeepOnTrack
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-slate-400 block mt-0.5">
            Finance
          </span>
        </div>
      )}
    </div>
  );
}
