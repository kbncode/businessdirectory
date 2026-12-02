"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { RegisterButton } from "@/components/header/RegisterButton";

// Signed-in desktop header link to the dashboard, styled like the main nav.
export function HeaderDashboardLink() {
  const pathname = usePathname();
  const active = pathname === "/dashboard";
  return (
    <Link
      href="/dashboard"
      aria-current={active ? "page" : undefined}
      className={cn(
        "focus-ring relative inline-flex min-h-tap items-center whitespace-nowrap rounded-btn text-[15px] font-semibold transition-colors duration-base",
        active ? "text-primary" : "text-fg hover:text-primary"
      )}
    >
      Dashboard
      {active && <span aria-hidden="true" className="absolute inset-x-0 bottom-2 h-0.5 rounded-chip bg-primary" />}
    </Link>
  );
}

// The business form pages, where "Register your business" would link to
// the page the member is already on.
function isBusinessFormPage(pathname: string) {
  return pathname === "/register" || /^\/my-listings\/[^/]+\/edit$/.test(pathname);
}

// "Register your business" for signed-in members, except on the form itself.
export function MemberRegisterButton() {
  const pathname = usePathname();
  if (isBusinessFormPage(pathname)) return null;
  return <RegisterButton />;
}
