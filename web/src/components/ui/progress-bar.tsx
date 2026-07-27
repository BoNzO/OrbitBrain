interface Props {
  value: number;
  label?: string;
  showPercent?: boolean;
  className?: string;
}

export function ProgressBar({
  value,
  label,
  showPercent = true,
  className = "",
}: Props) {
  return (
    <div className={`w-full ${className}`}>
      {label && <p className="text-ink-mid text-sm mb-3">{label}</p>}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-[6px] bg-elevated rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-deep to-violet-mid transition-all duration-1000 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          />
        </div>
        {showPercent && (
          <span className="text-violet-mid text-xs min-w-[3ch] text-right font-mono">
            {Math.round(value)}%
          </span>
        )}
      </div>
    </div>
  );
}
