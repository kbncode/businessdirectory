"use client";

import { forwardRef, type ReactNode, type TextareaHTMLAttributes } from "react";
import { FieldError, FieldHelp, FieldLabel, inputClasses, useFieldIds } from "@/components/forms/TextField";

export interface TextareaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> {
  label: string;
  help?: ReactNode;
  error?: ReactNode;
  // Show "120 / 500" under the field. Needs maxLength.
  showCounter?: boolean;
}

// Multi-line input in the same style as TextField, with an optional
// character counter (announced politely only near the limit).
export const TextareaField = forwardRef<HTMLTextAreaElement, TextareaFieldProps>(function TextareaField(
  { label, help, error, showCounter = false, id, rows = 4, ...props },
  ref
) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);
  const counterId = `${inputId}-counter`;
  const max = props.maxLength;
  const length = String(props.value ?? "").length;
  const counter = showCounter && max ? { length, max, near: max - length <= Math.max(20, Math.round(max * 0.1)) } : null;

  return (
    <div>
      <div className="mb-2">
        <FieldLabel htmlFor={inputId} required={props.required}>
          {label}
        </FieldLabel>
      </div>
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={[describedBy, counter ? counterId : null].filter(Boolean).join(" ") || undefined}
        // inputClasses sets a 48px height; a textarea grows with `rows`.
        className={inputClasses(Boolean(error), "h-auto min-h-[96px] resize-y py-3 leading-relaxed")}
        {...props}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {error && <FieldError id={errorId}>{error}</FieldError>}
          {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}
        </div>
        {counter && (
          <p
            id={counterId}
            aria-live={counter.near ? "polite" : "off"}
            className={`mt-2 shrink-0 text-[13px] tabular-nums ${counter.near ? "font-semibold text-fg" : "text-muted"}`}
          >
            {counter.length} / {counter.max}
            <span className="sr-only"> characters</span>
          </p>
        )}
      </div>
    </div>
  );
});
