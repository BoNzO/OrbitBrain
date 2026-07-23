interface Props {
  className?: string;
}

export function PrivacyBox({ className = "" }: Props) {
  return (
    <div
      className={`px-5 py-4 rounded-xl border border-brand-900/20 bg-brand-950/30 ${className}`}
    >
      <div className="flex items-center gap-2 mb-1">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#7c3aed"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        <p className="font-display text-brand-400 text-xs tracking-wider uppercase">
          Privacy al 100%
        </p>
      </div>
      <p className="font-body text-gray-600 text-xs leading-relaxed">
        Solo tu hai accesso ai tuoi dati. Le tue note vengono analizzate
        localmente. I tuoi dati sono tuoi. Sempre.
      </p>
    </div>
  );
}
