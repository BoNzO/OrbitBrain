interface Step {
  number: number;
  title: string;
  subtitle: string;
}

interface Props {
  steps: Step[];
  className?: string;
}

export function ProcessSteps({ steps, className = "" }: Props) {
  return (
    <div className={`w-full ${className}`}>
      <p className="font-display text-brand-400/60 text-xs tracking-[0.3em] uppercase mb-6 text-center">
        Cosa succede dietro le quinte?
      </p>
      <div className="flex flex-col gap-3">
        {steps.map((step, i) => (
          <div key={step.number} className="flex items-start gap-3">
            <div
              className="w-6 h-6 rounded-full bg-brand-600/20 border border-brand-600/30
              flex items-center justify-center shrink-0 mt-0.5"
            >
              <span className="font-display text-brand-400 text-[10px] font-bold">
                {step.number}
              </span>
            </div>
            <div className="flex-1">
              <p className="font-body text-gray-300 text-xs">{step.title}</p>
              <p className="font-body text-gray-600 text-[10px] mt-0.5">
                {step.subtitle}
              </p>
            </div>
            {i < steps.length - 1 && (
              <div className="hidden sm:flex items-center text-gray-700 mx-2">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M6 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
