import { CircleAlert } from "lucide-react";

// Form-level error (e.g. wrong password, rate limit) shown at the top of
// the card. role="alert" makes screen readers announce it when it appears.
export function FormErrorBanner({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-btn border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B]"
    >
      <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
