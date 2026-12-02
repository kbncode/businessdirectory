"use client";

import { forwardRef, type ReactNode, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { FieldError, FieldHelp, FieldLabel, inputClasses, useFieldIds } from "@/components/forms/TextField";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "className" | "children"> {
  label: string;
  options: SelectOption[];
  // First, empty option ("Select a business type"). Omit for no empty option.
  placeholder?: string;
  help?: ReactNode;
  error?: ReactNode;
}

// Native <select> styled like the text inputs (best on phones and for short
// lists). For long lists use SearchableSelect.
export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, options, placeholder, help, error, id, ...selectProps },
  ref
) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);

  return (
    <div>
      <div className="mb-2">
        <FieldLabel htmlFor={inputId} required={selectProps.required}>
          {label}
        </FieldLabel>
      </div>
      <div className="relative">
        <select
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClasses(Boolean(error), "cursor-pointer appearance-none pr-11")}
          {...selectProps}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}
    </div>
  );
});
