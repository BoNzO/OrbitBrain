interface Props {
  number: number;
  active?: boolean;
  className?: string;
}

export function StepBadge({ number, active = true, className = "" }: Props) {
  return (
    <div
      className={`w-7 h-7 rounded-full flex items-center justify-center
        font-sans text-xs font-bold shrink-0
        ${active ? "bg-violet text-white" : "bg-elevated text-ink-mid"}
        ${className}`}
    >
      {number}
    </div>
  );
}
