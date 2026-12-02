import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-viewer";

// Server Component with an inline server action, same pattern as
// components/owner/OwnerLogoutButton.tsx. It's passed into the client
// AccountMenu / MobileMenu as a prop, because a client component can
// receive a server component but can't import one.
export function HeaderLogoutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/" });
      }}
    >
      <button
        type="submit"
        className="focus-ring flex min-h-tap w-full items-center gap-3 rounded-btn px-3 text-left text-sm font-semibold text-fg transition-colors duration-base hover:bg-primary-soft hover:text-primary-hover"
      >
        <LogOut className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        Logout
      </button>
    </form>
  );
}
