"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { FIELD_DISABLED, FieldError, FieldHelp, FieldLabel, useFieldIds } from "@/components/forms/TextField";

export interface PrefixFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "prefix"> {
  label: string;
  // Fixed text in a grey box before the input, e.g. "+91" or "https://".
  prefix: string;
  help?: ReactNode;
  error?: ReactNode;
}

// Text input with a grey prefix box. The prefix is display only: it's part
// of the accessible description, not of the value.
export const PrefixField = forwardRef<HTMLInputElement, PrefixFieldProps>(function PrefixField(
  { label, prefix, help, error, id, disabled, ...inputProps },
  ref
) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);
  const prefixId = `${inputId}-prefix`;

  return (
    <div>
      <div className="mb-2">
        <FieldLabel htmlFor={inputId} required={inputProps.required}>
          {label}
        </FieldLabel>
      </div>
      <div
        className={[
          "flex h-12 w-full overflow-hidden rounded-btn border bg-surface transition-[border-color,box-shadow] duration-fast focus-within:ring-[3px]",
          error
            ? "border-[#B91C1C] focus-within:ring-[rgba(185,28,28,0.15)]"
            : "border-[#D9D0C3] focus-within:border-primary focus-within:ring-[rgba(194,65,12,0.15)]",
        ].join(" ")}
      >
        <span
          id={prefixId}
          className="flex shrink-0 select-none items-center border-r border-[#D9D0C3] bg-[#F6F3EE] px-3 text-base text-muted"
        >
          {prefix}
        </span>
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={[prefixId, describedBy].filter(Boolean).join(" ")}
          className={`h-full min-w-0 flex-1 bg-surface px-3 text-base text-fg placeholder:text-muted focus:outline-none ${FIELD_DISABLED}`}
          {...inputProps}
        />
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}
    </div>
  );
});
