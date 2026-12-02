"use client";

import { createContext, forwardRef, useContext, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { CircleAlert } from "lucide-react";

// Shared input styling (also used by PasswordField and components/forms/*).
// 48px tall, 16px text, 10px radius, border #D9D0C3, focus border #C2410C +
// 3px rgba(194,65,12,.15) ring; error border #B91C1C; disabled #F6F3EE.
export const FIELD_DISABLED = "disabled:cursor-not-allowed disabled:bg-[#F6F3EE] disabled:text-muted";

export function inputClasses(hasError: boolean, extra = "") {
  return [
    "block h-12 w-full rounded-btn border bg-surface px-4 text-base text-fg placeholder:text-muted",
    "transition-[border-color,box-shadow] duration-fast focus:outline-none focus:ring-[3px]",
    FIELD_DISABLED,
    hasError
      ? "border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[rgba(185,28,28,0.15)]"
      : "border-[#D9D0C3] focus:border-primary focus:ring-[rgba(194,65,12,0.15)]",
    extra,
  ].join(" ");
}

// Forms that say "Fields marked * are required" wrap their fields in
// <ShowRequiredMarks>; required fields then get a red * after the label.
// Off by default, so the auth pages (every field required) stay unmarked.
const RequiredMarkContext = createContext(false);

export function ShowRequiredMarks({ children }: { children: ReactNode }) {
  return <RequiredMarkContext.Provider value={true}>{children}</RequiredMarkContext.Provider>;
}

// The red *, hidden from screen readers (the control's `required` /
// aria-required already says it).
export function RequiredMark({ required }: { required?: boolean }) {
  const show = useContext(RequiredMarkContext);
  if (!show || !required) return null;
  return (
    <span aria-hidden="true" className="ml-0.5 text-[#B91C1C]">
      *
    </span>
  );
}

export function FieldLabel({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-fg">
      {children}
      <RequiredMark required={required} />
    </label>
  );
}

export function FieldHelp({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 text-[13px] text-muted">
      {children}
    </p>
  );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-[#B91C1C]">
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

// ids for helper/error text and the aria-describedby that links them.
export function useFieldIds(id: string | undefined, help: unknown, error: unknown) {
  const generated = useId();
  const inputId = id ?? generated;
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;
  const describedBy = [error ? errorId : null, help ? helpId : null].filter(Boolean).join(" ") || undefined;
  return { inputId, helpId, errorId, describedBy };
}

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  label: string;
  help?: ReactNode;
  // Text, or text with a link (e.g. "Log in instead").
  error?: ReactNode;
  // Extra content to the right of the label (e.g. a "Forgot password?" link).
  labelAside?: ReactNode;
}

// Labelled text input with optional helper text and an error state
// (red border, message with icon, aria-invalid + aria-describedby).
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, help, error, labelAside, id, ...inputProps },
  ref
) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={inputId} required={inputProps.required}>
          {label}
        </FieldLabel>
        {labelAside}
      </div>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={inputClasses(Boolean(error))}
        {...inputProps}
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {/* Helper text that would only repeat the error is hidden. */}
      {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}
    </div>
  );
});
