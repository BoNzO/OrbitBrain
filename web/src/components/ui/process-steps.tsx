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
      <p className="font-display text-gray-600 text-xs tracking-[0.3em] uppercase mb-6 text-center">
        Cosa succede dietro le quinte?
      </p>
      <div className="flex flex-col gap-0">
        {steps.map((step, i) => (
          <div key={step.number} className="flex items-start gap-4">
            {/* Left column: badge + connector line */}
            <div className="flex flex-col items-center shrink-0">
              <div
                className="w-7 h-7 rounded-full bg-brand-600/15 border border-brand-500/30
                flex items-center justify-center"
              >
                <span className="font-display text-brand-400 text-xs font-bold">
                  {step.number}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className="w-px flex-1 bg-gradient-to-b from-brand-600/20 to-transparent min-h-[24px]" />
              )}
            </div>

            {/* Right column: text */}
            <div className="pb-6 flex-1">
              <p className="font-body text-gray-300 text-sm">{step.title}</p>
              <p className="font-body text-gray-600 text-xs mt-1">
                {step.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
