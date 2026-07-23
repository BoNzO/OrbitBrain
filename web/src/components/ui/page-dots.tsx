interface Props {
  total: number;
  active: number;
  className?: string;
}

export function PageDots({ total, active, className = "" }: Props) {
  return (
    <div className={`flex items-center justify-center gap-2 ${className}`}>
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i === active ? "w-3 h-1.5 bg-brand-500" : "w-1.5 h-1.5 bg-void-700"
          }`}
        />
      ))}
    </div>
  );
}
