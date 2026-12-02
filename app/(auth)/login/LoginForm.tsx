"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useFormState } from "react-dom";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { TextField } from "@/components/forms/TextField";
import { PasswordField } from "@/components/forms/PasswordField";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormErrorBanner } from "@/components/forms/FormErrorBanner";
import { FormSuccessBanner } from "@/components/forms/FormSuccessBanner";
import { nextParamFrom } from "@/lib/safe-redirect";
import { loginAction, type LoginState } from "./actions";

type Field = "email" | "password";
type Errors = Partial<Record<Field, string>>;

const initialState: LoginState = {};

const FIELD_IDS: Record<Field, string> = { email: "login-email", password: "login-password" };

function validate(form: HTMLFormElement): Errors {
  const data = new FormData(form);
  const email = String(data.get("email") || "").trim();
  const password = String(data.get("password") || "");
  const errors: Errors = {};
  if (!email) errors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address, like you@example.com.";
  if (!password) errors.password = "Enter your password.";
  return errors;
}

function focusFirst(errors: Errors) {
  const first = (Object.keys(FIELD_IDS) as Field[]).find((f) => errors[f]);
  if (first) document.getElementById(FIELD_IDS[first])?.focus();
}

export function LoginForm() {
  const searchParams = useSearchParams();
  // Same-site path only (lib/safe-redirect.ts); the server checks again.
  const next = nextParamFrom(searchParams);
  const [state, formAction] = useFormState(loginAction, initialState);

  // Browser-side checks run first; server field errors replace them after
  // a submit. Editing a field clears its own message.
  const [errors, setErrors] = useState<Errors>({});
  useEffect(() => {
    const next = state.fieldErrors ?? {};
    setErrors(next);
    focusFirst(next);
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const found = validate(event.currentTarget);
    if (Object.keys(found).length > 0) {
      event.preventDefault();
      setErrors(found);
      focusFirst(found);
    }
  }

  const clear = (field: Field) => () => setErrors((e) => (e[field] ? { ...e, [field]: undefined } : e));

  return (
    <div>
      <h1 className="font-heading text-[30px] font-bold leading-tight text-fg">Log in</h1>
      <p className="mt-2 text-base text-muted">Good to see you again.</p>

      <form action={formAction} onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
        <FormErrorBanner message={state.error} />
        {/* After a password reset (/reset-password redirects here with ?reset=1). */}
        {!state.error && searchParams.get("reset") === "1" && (
          <FormSuccessBanner message="Your password has been updated. Log in with your new password." />
        )}
        <input type="hidden" name="next" value={next} />

        <TextField
          id={FIELD_IDS.email}
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          required
          // ?email= pre-fills (e.g. "Log in instead" from sign-up).
          defaultValue={state.values?.email ?? searchParams.get("email") ?? undefined}
          error={errors.email}
          onChange={clear("email")}
        />

        <PasswordField
          id={FIELD_IDS.password}
          name="password"
          label="Password"
          autoComplete="current-password"
          required
          error={errors.password}
          onChange={clear("password")}
          labelAside={
            <Link
              href="/forgot-password"
              className="focus-ring -my-3 inline-flex min-h-tap items-center rounded-btn text-sm font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
            >
              Forgot password?
            </Link>
          }
        />

        <label className="-my-2 flex min-h-tap cursor-pointer items-center gap-3 self-start text-base text-fg">
          <input
            type="checkbox"
            name="remember"
            value="1"
            defaultChecked={state.values?.remember ?? true}
            className="focus-ring h-5 w-5 shrink-0 cursor-pointer rounded accent-primary"
          />
          Keep me logged in
        </label>

        <SubmitButton label="Log in" pendingLabel="Logging in…" />
      </form>

      <p className="mt-6 border-t border-line pt-6 text-center text-base text-muted">
        New to KBN?{" "}
        <Link
          href={`/signup?next=${encodeURIComponent(next)}`}
          className="focus-ring inline-flex min-h-tap items-center rounded-btn font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
