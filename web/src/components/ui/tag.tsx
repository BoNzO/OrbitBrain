interface Props {
  label: string;
  className?: string;
}

export function Tag({ label, className = "" }: Props) {
  return (
    <span
      className={`bg-elevated border border-line-soft text-ink-mid text-xs
        px-3 py-[7px] rounded-full ${className}`}
    >
      {label}
    </span>
  );
}
