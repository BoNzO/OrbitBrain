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
      <p className="text-ink-low text-xs tracking-[0.3em] uppercase mb-6 text-center font-semibold">
        Cosa succede dietro le quinte?
      </p>
      <div className="flex flex-col gap-0">
        {steps.map((step, i) => (
          <div key={step.number} className="flex items-start gap-4">
            <div className="flex flex-col items-center shrink-0">
              <div
                className="w-7 h-7 rounded-full bg-violet/15 border border-violet-mid/30
                flex items-center justify-center"
              >
                <span className="font-sans text-violet-mid text-xs font-bold">
                  {step.number}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className="w-px flex-1 bg-gradient-to-b from-violet-mid/20 to-transparent min-h-[24px]" />
              )}
            </div>
            <div className="pb-6 flex-1">
              <p className="text-ink-hi text-sm">{step.title}</p>
              <p className="text-ink-low text-xs mt-1">{step.subtitle}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
