"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useFormState } from "react-dom";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Honeypot } from "@/components/ui/Honeypot";
import { TextField } from "@/components/forms/TextField";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormErrorBanner } from "@/components/forms/FormErrorBanner";
import { FormSuccessBanner } from "@/components/forms/FormSuccessBanner";
import { forgotPasswordAction, type ForgotPasswordState } from "./actions";

const initialState: ForgotPasswordState = {};

// Shown after every valid request, whether or not the email has an account,
// so the page never reveals which emails are registered.
const RESET_SENT_MESSAGE = "If an account exists for this email, we've sent a reset link.";

function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : "Enter a valid email address, like you@example.com.";
}

export function ForgotPasswordForm() {
  const [state, formAction] = useFormState(forgotPasswordAction, initialState);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    setError(state.fieldErrors?.email);
    if (state.fieldErrors?.email) document.getElementById("forgot-email")?.focus();
  }, [state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const message = validateEmail(String(new FormData(event.currentTarget).get("email") || ""));
    if (message) {
      event.preventDefault();
      setError(message);
      document.getElementById("forgot-email")?.focus();
    }
  }

  return (
    <div>
      <h1 className="font-heading text-[30px] font-bold leading-tight text-fg">Reset your password</h1>
      <p className="mt-2 text-base text-muted">Enter your email and we&apos;ll send you a link to set a new password.</p>

      {state.sent ? (
        <div className="mt-6 flex flex-col gap-4">
          <FormSuccessBanner message={RESET_SENT_MESSAGE} />
          <p className="text-sm text-muted">
            The link works once and expires in 1 hour. Didn&apos;t get it? Check your spam folder, or try again in a few
            minutes.
          </p>
        </div>
      ) : (
        <form action={formAction} onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
          <FormErrorBanner message={state.error} />
          <Honeypot />
          <TextField
            id="forgot-email"
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            required
            defaultValue={state.values?.email}
            error={error}
            onChange={() => error && setError(undefined)}
          />
          <SubmitButton label="Send reset link" pendingLabel="Sending…" />
        </form>
      )}

      <p className="mt-6 border-t border-line pt-6 text-center">
        <Link
          href="/login"
          className="focus-ring inline-flex min-h-tap items-center gap-2 rounded-btn text-base font-semibold text-primary transition-colors duration-base hover:text-primary-hover"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          Back to log in
        </Link>
      </p>
    </div>
  );
}
