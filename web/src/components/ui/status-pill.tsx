interface Props {
  label: string;
  active?: boolean;
  className?: string;
}

export function StatusPill({ label, active = false, className = "" }: Props) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold
        px-3.5 py-[7px] rounded-full
        ${
          active
            ? "bg-[rgba(76,199,144,0.14)] text-planet-green"
            : "bg-[rgba(255,255,255,0.06)] text-ink-mid"
        }
        ${className}`}
    >
      {active && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {label}
    </span>
  );
}
