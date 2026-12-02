import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to manage your business listing, offers and profile views on the KBN Business Directory.",
};

export default function LoginPage() {
  return (
    <AuthLayout
      title="Welcome back to the KBN network"
      subtitle="Log in to manage your business listing, offers and profile views."
      benefits={[
        "Update your business details anytime",
        "Post offers for the community",
        "See how many people viewed your profile",
      ]}
    >
      {/* LoginForm reads ?callbackUrl= with useSearchParams. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
