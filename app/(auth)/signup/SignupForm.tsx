"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useFormState } from "react-dom";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Honeypot } from "@/components/ui/Honeypot";
import { TextField } from "@/components/forms/TextField";
import { PasswordField } from "@/components/forms/PasswordField";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormErrorBanner } from "@/components/forms/FormErrorBanner";
import { DEFAULT_AFTER_SIGNUP, nextParamFrom } from "@/lib/safe-redirect";
import { signupAction, type SignupState } from "./actions";

type Field = "name" | "email" | "password";
type Errors = Partial<Record<Field, ReactNode>>;

const initialState: SignupState = {};

const FIELD_IDS: Record<Field, string> = { name: "signup-name", email: "signup-email", password: "signup-password" };

// Same rules as the server (app/(auth)/signup/actions.ts).
function validateField(field: Field, value: string): string | undefined {
  if (field === "name") return value.trim() ? undefined : "Enter your full name.";
  if (field === "email") {
    const email = value.trim();
    if (!email) return "Enter your email address.";
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : "Enter a valid email address, like you@example.com.";
  }
  if (!value) return "Create a password.";
  return value.length >= 8 ? undefined : "Use at least 8 characters.";
}

function validateForm(form: HTMLFormElement): Errors {
  const data = new FormData(form);
  const errors: Errors = {};
  for (const field of Object.keys(FIELD_IDS) as Field[]) {
    const message = validateField(field, String(data.get(field) || ""));
    if (message) errors[field] = message;
  }
  return errors;
}

function focusFirst(errors: Errors) {
  const first = (Object.keys(FIELD_IDS) as Field[]).find((f) => errors[f]);
  if (first) document.getElementById(FIELD_IDS[first])?.focus();
}

// "Step 1 of 3" of registering a business: account → business details → verified.
function StepIndicator() {
  return (
    <div className="mb-6 flex items-center gap-3">
      <span className="shrink-0 text-sm font-bold uppercase tracking-[0.08em] text-primary">Step 1 of 3</span>
      <div
        className="grid flex-1 grid-cols-3 gap-1"
        role="progressbar"
        aria-label="Registration progress"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={1}
        aria-valuetext="Step 1 of 3: create your account"
      >
        <span className="h-1 rounded-chip bg-primary" />
        <span className="h-1 rounded-chip bg-line" />
        <span className="h-1 rounded-chip bg-line" />
      </div>
    </div>
  );
}

export function SignupForm() {
  const searchParams = useSearchParams();
  // After sign-up: ?next= if present and safe, else step 2 (/register).
  const next = nextParamFrom(searchParams, DEFAULT_AFTER_SIGNUP);
  const registering = next === DEFAULT_AFTER_SIGNUP;
  const [state, formAction] = useFormState(signupAction, initialState);

  const [errors, setErrors] = useState<Errors>({});
  // Fields the user has left at least once: only these validate as you type.
  const touched = useRef<Set<Field>>(new Set());

  // Server result replaces browser-side errors. "Already registered" gets a
  // "Log in instead" link that carries the email and the next step.
  useEffect(() => {
    const next_: Errors = { ...(state.fieldErrors ?? {}) };
    if (state.emailTaken && state.fieldErrors?.email) {
      const email = state.values?.email ?? "";
      next_.email = (
        <>
          {state.fieldErrors.email}{" "}
          <Link
            href={`/login?next=${encodeURIComponent(next)}&email=${encodeURIComponent(email)}`}
            className="underline underline-offset-2 hover:text-[#7F1D1D]"
          >
            Log in instead
          </Link>
        </>
      );
    }
    setErrors(next_);
    focusFirst(next_);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per server response
  }, [state]);

  // The email the server said is taken: its message (with the "Log in
  // instead" link) stays until the email is actually changed, so clicking
  // that link doesn't re-validate the field and remove the link mid-click.
  const takenEmail = state.emailTaken ? (state.values?.email ?? "").toLowerCase() : null;

  function check(field: Field, value: string) {
    if (field === "email" && takenEmail && value.trim().toLowerCase() === takenEmail) return;
    setErrors((e) => ({ ...e, [field]: validateField(field, value) }));
  }

  // Pressing the submit button blurs the focused field first. Validating on
  // that blur could show an error that pushes the button down before the
  // mouse is released, losing the click. Submit validates everything anyway.
  const pressingSubmit = useRef(false);
  function onPointerDownCapture(event: React.PointerEvent<HTMLFormElement>) {
    if ((event.target as HTMLElement).closest("button[type=submit]")) {
      pressingSubmit.current = true;
      window.addEventListener("pointerup", () => setTimeout(() => (pressingSubmit.current = false), 0), { once: true });
    }
  }

  // Inline validation: on leaving a field, then live while it has an error.
  const fieldProps = (field: Field) => ({
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      touched.current.add(field);
      if (pressingSubmit.current) return;
      check(field, e.target.value);
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (touched.current.has(field) || errors[field]) check(field, e.target.value);
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const found = validateForm(event.currentTarget);
    (Object.keys(FIELD_IDS) as Field[]).forEach((f) => touched.current.add(f));
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setErrors(found);
      focusFirst(found);
    }
  }

  return (
    <div>
      {registering && <StepIndicator />}
      <h1 className="font-heading text-[30px] font-bold leading-tight text-fg">Create your account</h1>
      <p className="mt-2 text-base text-muted">
        {registering ? "Next you'll add your business details." : "It's free and takes under a minute."}
      </p>

      <form
        action={formAction}
        onSubmit={handleSubmit}
        onPointerDownCapture={onPointerDownCapture}
        noValidate
        className="mt-6 flex flex-col gap-5"
      >
        <FormErrorBanner message={state.error} />
        <input type="hidden" name="next" value={next} />
        <Honeypot />

        <TextField
          id={FIELD_IDS.name}
          name="name"
          type="text"
          label="Full name"
          autoComplete="name"
          placeholder="e.g. Chirag Vaghela"
          required
          defaultValue={state.values?.name}
          error={errors.name}
          {...fieldProps("name")}
        />

        <TextField
          id={FIELD_IDS.email}
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          defaultValue={state.values?.email}
          help="We'll send listing updates here."
          error={errors.email}
          {...fieldProps("email")}
        />

        <PasswordField
          id={FIELD_IDS.password}
          name="password"
          label="Password"
          autoComplete="new-password"
          required
          minLength={8}
          help="Use at least 8 characters."
          showStrength
          error={errors.password}
          {...fieldProps("password")}
        />

        <SubmitButton label="Create account" pendingLabel="Creating account…" />
      </form>

      <p className="mt-6 border-t border-line pt-6 text-center text-base text-muted">
        Already have an account?{" "}
        <Link
          href={`/login?next=${encodeURIComponent(next)}`}
          className="focus-ring inline-flex min-h-tap items-center rounded-btn font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
