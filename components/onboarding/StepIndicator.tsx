"use client";

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3;
}

const STEPS: Array<{ step: 1 | 2 | 3; label: string }> = [
  { step: 1, label: "Name" },
  { step: 2, label: "Partner type" },
  { step: 3, label: "Behaviour" },
];

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  return (
    <nav aria-label="Character creation progress" className="w-full">
      <div className="flex items-center justify-between text-[13px] text-ink-muted">
        <span>Step {currentStep} of 3</span>
        <span className="font-medium text-ink-secondary">
          {STEPS.find((s) => s.step === currentStep)?.label}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {STEPS.map((item) => {
          const active = item.step === currentStep;
          const completed = item.step < currentStep;
          return (
            <div
              key={item.step}
              className={`h-1.5 rounded-full transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                active
                  ? "bg-teal dark:bg-salmon"
                  : completed
                    ? "bg-salmon dark:bg-teal"
                    : "bg-raised"
              }`}
            />
          );
        })}
      </div>
    </nav>
  );
}
