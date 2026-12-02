"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useFormState } from "react-dom";
import Link from "next/link";
import { PasswordField } from "@/components/forms/PasswordField";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormErrorBanner } from "@/components/forms/FormErrorBanner";
import { resetPasswordAction, type ResetPasswordState } from "./actions";

type Field = "password" | "confirm";
type Errors = Partial<Record<Field, string>>;

const initialState: ResetPasswordState = {};
const IDS: Record<Field, string> = { password: "reset-password", confirm: "reset-confirm" };

function validate(password: string, confirm: string): Errors {
  const errors: Errors = {};
  if (!password) errors.password = "Create a new password.";
  else if (password.length < 8) errors.password = "Use at least 8 characters.";
  if (!confirm) errors.confirm = "Type the new password again.";
  else if (password && confirm !== password) errors.confirm = "The passwords don't match.";
  return errors;
}

function focusFirst(errors: Errors) {
  const first = (Object.keys(IDS) as Field[]).find((f) => errors[f]);
  if (first) document.getElementById(IDS[first])?.focus();
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useFormState(resetPasswordAction, initialState);
  const [errors, setErrors] = useState<Errors>({});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const next = state.fieldErrors ?? {};
    setErrors(next);
    focusFirst(next);
  }, [state]);

  function values() {
    const data = new FormData(formRef.current ?? undefined);
    return { password: String(data.get("password") || ""), confirm: String(data.get("confirm") || "") };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const { password, confirm } = values();
    const found = validate(password, confirm);
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setErrors(found);
      focusFirst(found);
    }
  }

  // While an error is showing, re-check as the user types.
  function recheck(field: Field) {
    if (!errors[field]) return;
    const { password, confirm } = values();
    setErrors((e) => ({ ...e, [field]: validate(password, confirm)[field] }));
  }

  if (state.linkInvalid) return <InvalidResetLink />;

  return (
    <div>
      <h1 className="font-heading text-[30px] font-bold leading-tight text-fg">Choose a new password</h1>
      <p className="mt-2 text-base text-muted">You&apos;ll use it to log in from now on.</p>

      <form ref={formRef} action={formAction} onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
        <FormErrorBanner message={state.error} />
        <input type="hidden" name="token" value={token} />

        <PasswordField
          id={IDS.password}
          name="password"
          label="New password"
          autoComplete="new-password"
          required
          minLength={8}
          help="Use at least 8 characters."
          showStrength
          error={errors.password}
          onChange={() => recheck("password")}
        />
        <PasswordField
          id={IDS.confirm}
          name="confirm"
          label="Confirm new password"
          autoComplete="new-password"
          required
          error={errors.confirm}
          onChange={() => recheck("confirm")}
        />

        <SubmitButton label="Update password" pendingLabel="Updating password…" />
      </form>
    </div>
  );
}

// Shown for a missing, expired, already-used or replaced link.
export function InvalidResetLink() {
  return (
    <div>
      <h1 className="font-heading text-[30px] font-bold leading-tight text-fg">This link has expired</h1>
      <p className="mt-2 text-base text-muted">
        Reset links work once and expire after 1 hour. Requesting a new link also cancels older ones.
      </p>
      <Link
        href="/forgot-password"
        className="focus-ring mt-6 inline-flex h-[52px] w-full items-center justify-center rounded-[12px] bg-primary px-6 text-base font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
      >
        Request a new link
      </Link>
      <p className="mt-6 border-t border-line pt-6 text-center">
        <Link
          href="/login"
          className="focus-ring inline-flex min-h-tap items-center rounded-btn text-base font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
        >
          Back to log in
        </Link>
      </p>
    </div>
  );
}
