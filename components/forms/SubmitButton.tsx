"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

// Full-width primary submit button for server-action forms. While the form
// is submitting it shows a spinner + `pendingLabel` and is disabled, so a
// second click can't submit twice.
export function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className="focus-ring inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-primary px-6 text-base font-semibold text-white transition-colors duration-base hover:bg-primary-hover disabled:cursor-wait disabled:bg-primary-hover"
    >
      {pending && <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" strokeWidth={2.5} aria-hidden="true" />}
      {pending ? pendingLabel : label}
    </button>
  );
}
