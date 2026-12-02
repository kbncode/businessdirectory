"use client";

import { forwardRef, useImperativeHandle, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { FieldError, FieldHelp, FieldLabel, inputClasses, useFieldIds } from "@/components/forms/TextField";

// ---------- Strength meter (sign up only) ----------

const LEVELS = [
  { label: "Weak", color: "bg-[#B91C1C]" },
  { label: "Fair", color: "bg-[#B45309]" },
  { label: "Good", color: "bg-[#15803D]" },
  { label: "Strong", color: "bg-[#166534]" },
] as const;

// 0 = empty, 1–4 = weak/fair/good/strong. A guide only: the server rule is
// just "at least 8 characters".
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  if (password.length < 8) return 1;
  let variety = 0;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) variety++;
  if (/\d/.test(password)) variety++;
  if (/[^A-Za-z0-9]/.test(password)) variety++;
  if (password.length >= 12) variety++;
  if (variety >= 3) return 4;
  if (variety === 2) return 3;
  return 2;
}

function StrengthBar({ password }: { password: string }) {
  const score = passwordStrength(password);
  const level = score > 0 ? LEVELS[score - 1] : null;
  return (
    <div className="mt-2">
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {LEVELS.map((_, i) => (
          <span key={i} className={`h-1 rounded-chip ${level && i < score ? level.color : "bg-line"}`} />
        ))}
      </div>
      <p className="mt-1 text-[13px] text-muted" aria-live="polite">
        {level ? `Password strength: ${level.label}` : ""}
      </p>
    </div>
  );
}

// ---------- Field ----------

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "type"> {
  label: string;
  help?: ReactNode;
  error?: ReactNode;
  labelAside?: ReactNode;
  showStrength?: boolean;
}

// Password input with a 44×44 show/hide button inside on the right. The
// button keeps focus in the field (mouse presses don't steal focus; after a
// keyboard toggle focus returns to the input).
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
  { label, help, error, labelAside, showStrength = false, id, onChange, ...inputProps },
  ref
) {
  const { inputId, helpId, errorId, describedBy } = useFieldIds(id, help && help !== error ? help : undefined, error);
  const [visible, setVisible] = useState(false);
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

  function toggle() {
    const input = inputRef.current;
    const caret = input ? [input.selectionStart, input.selectionEnd] : null;
    setVisible((v) => !v);
    // Restore focus + caret after the type switch re-renders the input.
    requestAnimationFrame(() => {
      if (!input) return;
      input.focus();
      if (caret && caret[0] !== null) input.setSelectionRange(caret[0], caret[1]);
    });
  }

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
        {labelAside}
      </div>
      <div className="relative">
        <input
          ref={inputRef}
          id={inputId}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClasses(Boolean(error), "pr-14")}
          onChange={(e) => {
            setValue(e.target.value);
            onChange?.(e);
          }}
          {...inputProps}
        />
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggle}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls={inputId}
          className="focus-ring absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-btn text-muted transition-colors duration-fast hover:text-fg"
        >
          {visible ? (
            <EyeOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>
      {error && <FieldError id={errorId}>{error}</FieldError>}
      {/* Helper text that would only repeat the error is hidden. */}
      {help && help !== error && <FieldHelp id={helpId}>{help}</FieldHelp>}
      {showStrength && <StrengthBar password={value} />}
    </div>
  );
});
