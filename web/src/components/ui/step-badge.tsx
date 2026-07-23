interface Props {
  number: number;
  className?: string;
}

export function StepBadge({ number, className = "" }: Props) {
  return (
    <div
      className={`w-6 h-6 rounded-full bg-brand-600 flex items-center justify-center
        text-white text-xs font-bold font-display ${className}`}
    >
      {number}
    </div>
  );
}
