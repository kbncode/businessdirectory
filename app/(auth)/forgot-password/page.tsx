import type { Metadata } from "next";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Get a secure link to set a new password for your KBN Business Directory account.",
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Get back into your account"
      subtitle="We'll email you a secure link to set a new password."
      benefits={[
        "The link works once and expires in 1 hour",
        "Your listings and offers stay as they are",
        "Only you can open the link we send",
      ]}
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
