interface Props {
  children: React.ReactNode;
  className?: string;
}

export function IconBadge({ children, className = "" }: Props) {
  return (
    <div
      className={`w-10 h-10 rounded-[12px] bg-violet/14 text-violet-mid
        flex items-center justify-center shrink-0 ${className}`}
    >
      {children}
    </div>
  );
}
