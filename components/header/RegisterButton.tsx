import Link from "next/link";
import { Plus } from "lucide-react";
import { REGISTER_HREF } from "@/lib/site-nav";

// Primary "Register your business" button in the header. No hooks, so it
// renders from both the server Header and the client guest-actions switcher.
export function RegisterButton() {
  return (
    <Link
      href={REGISTER_HREF}
      className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 whitespace-nowrap rounded-btn bg-primary px-3 text-sm font-semibold text-white transition-colors duration-base hover:bg-primary-hover min-[400px]:px-4 min-[900px]:px-5"
    >
      <Plus className="hidden h-4 w-4 shrink-0 min-[400px]:block" strokeWidth={2.5} aria-hidden="true" />
      Register your business
    </Link>
  );
}
