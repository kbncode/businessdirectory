"use client";

import { useId, type ReactNode } from "react";
import { Check, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { RequiredMark } from "@/components/forms/TextField";
import type { SelectOption } from "@/components/forms/SelectField";

// Chip-style radio and checkbox groups. Real inputs (visually hidden) inside
// labels, so native keyboard behaviour stays: arrow keys move between radios,
// Space toggles checkboxes. Each chip is at least 44px tall.

interface GroupShellProps {
  legend: string;
  required?: boolean;
  help?: ReactNode;
  error?: ReactNode;
  // Extra line next to the help text (e.g. "2 of 5 selected").
  status?: ReactNode;
  children: (ids: { describedBy?: string }) => ReactNode;
  id?: string;
}

function GroupShell({ legend, required, help, error, status, children, id }: GroupShellProps) {
  const generated = useId();
  const baseId = id ?? generated;
  const errorId = `${baseId}-error`;
  const helpId = `${baseId}-help`;
  const statusId = `${baseId}-status`;
  const describedBy = [error ? errorId : null, help ? helpId : null, status ? statusId : null].filter(Boolean).join(" ") || undefined;

  return (
    // tabIndex -1: the form can focus the group to show the first error.
    <fieldset id={baseId} tabIndex={-1} aria-describedby={describedBy} className="min-w-0 focus:outline-none">
      <legend className="mb-2 block text-sm font-semibold text-fg">
        {legend}
        <RequiredMark required={required} />
      </legend>
      <div className="flex flex-wrap gap-2">{children({ describedBy })}</div>
      {error && (
        <p id={errorId} className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-[#B91C1C]">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {(help || status) && (
        <div className="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] text-muted">
          {help && <p id={helpId}>{help}</p>}
          {status && (
            <p id={statusId} aria-live="polite" className="tabular-nums">
              {status}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}

function chipClass(checked: boolean, disabled: boolean, invalid: boolean) {
  return cn(
    "relative inline-flex min-h-tap cursor-pointer select-none items-center gap-2 rounded-chip border px-4 text-sm font-semibold transition-colors duration-fast",
    // Focus ring on the chip when its hidden input has keyboard focus.
    "has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
    // Selected: 2px #C2410C border (1px border + 1px inset ring, so the chip
    // keeps its size) on #FFF6EE.
    checked
      ? "border-primary bg-primary-soft text-primary-hover shadow-[inset_0_0_0_1px_#C2410C]"
      : invalid
        ? "border-[#B91C1C] bg-surface text-fg hover:border-primary"
        : "border-[#D9D0C3] bg-surface text-fg hover:border-primary",
    disabled && "cursor-not-allowed border-[#D9D0C3] bg-[#F6F3EE] text-muted hover:border-[#D9D0C3]"
  );
}

// ---------- Radio ----------

export interface ChipRadioGroupProps {
  id?: string;
  name: string;
  legend: string;
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  help?: ReactNode;
  error?: ReactNode;
}

export function ChipRadioGroup({ id, name, legend, options, value, onChange, required, disabled, help, error }: ChipRadioGroupProps) {
  return (
    <GroupShell id={id} legend={legend} required={required} help={help} error={error}>
      {({ describedBy }) =>
        options.map((o) => {
          const checked = o.value === value;
          return (
            <label key={o.value} className={chipClass(checked, Boolean(disabled), Boolean(error))}>
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                disabled={disabled}
                required={required}
                // Radios don't take aria-invalid; the error is linked by aria-describedby.
                aria-describedby={describedBy}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {checked && <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />}
              {o.label}
            </label>
          );
        })
      }
    </GroupShell>
  );
}

// ---------- Checkbox (with an optional maximum) ----------

export interface ChipCheckboxGroupProps {
  id?: string;
  name: string;
  legend: string;
  options: SelectOption[];
  values: string[];
  onChange: (values: string[]) => void;
  // Once reached, unchecked chips are disabled (checked ones can be removed).
  max?: number;
  required?: boolean;
  disabled?: boolean;
  help?: ReactNode;
  error?: ReactNode;
  // Replaces the default "2 of 5 selected" line.
  status?: ReactNode;
}

export function ChipCheckboxGroup({
  id,
  name,
  legend,
  options,
  values,
  onChange,
  max,
  required,
  disabled,
  help,
  error,
  status: statusOverride,
}: ChipCheckboxGroupProps) {
  const atMax = max !== undefined && values.length >= max;
  const status =
    statusOverride ??
    (max === undefined
      ? undefined
      : values.length > max
        ? `${values.length} selected: remove ${values.length - max} (maximum ${max})`
        : `${values.length} of ${max} selected`);

  function toggle(value: string) {
    if (values.includes(value)) onChange(values.filter((v) => v !== value));
    else if (!atMax) onChange([...values, value]);
  }

  return (
    <GroupShell id={id} legend={legend} required={required} help={help} error={error} status={status}>
      {({ describedBy }) =>
        options.map((o) => {
          const checked = values.includes(o.value);
          const blocked = Boolean(disabled) || (!checked && atMax);
          return (
            <label key={o.value} className={chipClass(checked, blocked, Boolean(error))}>
              <input
                type="checkbox"
                name={name}
                value={o.value}
                checked={checked}
                disabled={blocked}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                onChange={() => toggle(o.value)}
                className="sr-only"
              />
              {checked && <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden="true" />}
              {o.label}
            </label>
          );
        })
      }
    </GroupShell>
  );
}
