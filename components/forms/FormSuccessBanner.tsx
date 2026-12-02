import { CircleCheck } from "lucide-react";

// Positive form-level message (e.g. "Password updated", "Reset link sent").
// role="status" so screen readers announce it politely.
export function FormSuccessBanner({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-btn border border-[#86EFAC] bg-verified-soft px-4 py-3 text-sm font-semibold text-verified"
    >
      <CircleCheck className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
