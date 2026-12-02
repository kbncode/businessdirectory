import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { findUsableResetToken } from "@/lib/password-reset";
import { InvalidResetLink, ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

// The link is checked as soon as the page opens, so an expired, used or
// replaced link says so straight away instead of after typing a password.
// The action checks again (and claims the token atomically) on submit.
export default async function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = typeof searchParams.token === "string" ? searchParams.token : "";
  const usable = await findUsableResetToken(token);

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick a strong password you don't use on any other site."
      benefits={[
        "Use at least 8 characters",
        "Mix letters, numbers and symbols",
        "You'll log in with it from now on",
      ]}
    >
      {usable ? <ResetPasswordForm token={token} /> : <InvalidResetLink />}
    </AuthLayout>
  );
}
