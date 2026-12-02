import type { ReactNode } from "react";
import { designFontVariables } from "@/lib/fonts";

// Page frame for the add/edit business form and its Step 3 page (design
// system, see CLAUDE.md): optional "STEP N OF 3" bar, H1, intro, then the
// content. The two-column form + sidebar grid lives in RegisterForm, because
// the sidebar (progress, live preview) follows the form's state.
export const TOTAL_STEPS = 3;

interface BusinessFormLayoutProps {
  // Create shows "STEP 2 OF 3"; the Step 3 page passes 3; edit shows none.
  step?: number;
  title: string;
  intro: ReactNode;
  // Extra content under the intro (e.g. the "goes back to review" notice).
  notice?: ReactNode;
  children?: ReactNode;
}

export function BusinessFormLayout({ step, title, intro, notice, children }: BusinessFormLayoutProps) {
  return (
    <div data-ds className={`${designFontVariables} bg-canvas font-text text-fg`}>
      <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:pt-12">
        <header className="max-w-3xl">
          {step !== undefined && <StepProgress current={step} />}
          <h1 className="font-heading text-3xl font-bold leading-tight text-fg sm:text-4xl">{title}</h1>
          <div className="mt-3 text-base leading-relaxed text-muted">{intro}</div>
          {notice}
        </header>
        {children && <div className="mt-8">{children}</div>}
      </div>
    </div>
  );
}

export function StepProgress({ current }: { current: number }) {
  return (
    <div className="mb-4">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">
        Step {current} of {TOTAL_STEPS}
      </p>
      <div
        role="progressbar"
        aria-label="Registration progress"
        aria-valuemin={1}
        aria-valuemax={TOTAL_STEPS}
        aria-valuenow={current}
        aria-valuetext={`Step ${current} of ${TOTAL_STEPS}`}
        className="mt-2 flex max-w-sm gap-2"
      >
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-chip ${i < current ? "bg-primary" : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}
