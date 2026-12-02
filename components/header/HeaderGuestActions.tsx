"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { RegisterButton } from "@/components/header/RegisterButton";

// Right side of the header for signed-out visitors.
// - /signup: "Already a member?" + outlined "Log in"
// - /login:  "New to KBN?" + outlined "Sign up"
// - elsewhere: "Log in" link (desktop) + "Register your business"
// The switch link keeps ?next= (or the older ?callbackUrl=) so the user still ends up where
// they were heading.
export function HeaderGuestActions() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Carry the destination (?next=, or the older ?callbackUrl=) across.
  const next = searchParams.get("next") ?? searchParams.get("callbackUrl");
  const withCallback = (path: string) => (next ? `${path}?next=${encodeURIComponent(next)}` : path);

  const swap =
    pathname === "/signup"
      ? { prompt: "Already a member?", label: "Log in", href: withCallback("/login") }
      : pathname === "/login"
        ? { prompt: "New to KBN?", label: "Sign up", href: withCallback("/signup") }
        : null;

  if (swap) {
    return (
      <div className="flex items-center gap-3">
        <span className="hidden text-[15px] text-muted sm:inline">{swap.prompt}</span>
        <Link
          href={swap.href}
          className="focus-ring inline-flex min-h-tap items-center justify-center whitespace-nowrap rounded-btn border-2 border-fg px-5 text-sm font-semibold text-fg transition-colors duration-base hover:bg-fg hover:text-white"
        >
          {swap.label}
        </Link>
      </div>
    );
  }

  return <DefaultGuestActions />;
}

// Also the Suspense fallback while search params resolve.
export function DefaultGuestActions() {
  return (
    <>
      <Link
        href="/login"
        className="focus-ring hidden min-h-tap items-center rounded-btn px-1 text-[15px] font-semibold text-fg transition-colors duration-base hover:text-primary min-[900px]:inline-flex"
      >
        Log in
      </Link>
      <RegisterButton />
    </>
  );
}
