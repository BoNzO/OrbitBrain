interface Props {
  className?: string;
}

export function PrivacyBox({ className = "" }: Props) {
  return (
    <div
      className={`px-5 py-4 rounded-20 border border-violet/20 bg-violet/5 ${className}`}
    >
      <div className="flex items-center gap-2 mb-2">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#6C5DE8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" />
        </svg>
        <p className="font-sans text-violet-mid text-xs tracking-wider uppercase font-semibold">
          Importa sicuro
        </p>
      </div>
      <p className="text-ink-low text-xs leading-relaxed">
        Solo tu hai accesso ai tuoi dati. Le tue note vengono analizzate
        localmente. I tuoi dati sono tuoi. Sempre.
      </p>
    </div>
  );
}
