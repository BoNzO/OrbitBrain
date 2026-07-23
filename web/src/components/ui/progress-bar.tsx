interface Props {
  value: number; // 0-100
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
      {label && <p className="font-body text-gray-400 text-sm mb-3">{label}</p>}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-1 bg-void-700 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-600 to-brand-400 transition-all duration-1000 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          />
        </div>
        {showPercent && (
          <span className="font-display text-brand-400 text-xs tracking-wider min-w-[3ch] text-right">
            {Math.round(value)}%
          </span>
        )}
      </div>
    </div>
  );
}
