interface Props {
  total: number;
  active: number;
  className?: string;
}

export function PageDots({ total, active, className = "" }: Props) {
  return (
    <div className={`flex items-center justify-center gap-1.5 ${className}`}>
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i === active
              ? "w-[20px] h-[6px] bg-violet"
              : "w-[6px] h-[6px] bg-ink-low opacity-40"
          }`}
        />
      ))}
    </div>
  );
}
