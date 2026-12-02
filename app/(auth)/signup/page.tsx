import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = {
  title: "Sign up",
  description: "Create your free KBN account, then register your business in a few simple steps.",
};

export default function SignupPage() {
  return (
    <AuthLayout
      title="Join the KBN Business Directory"
      subtitle="Create your free account, then register your business in a few simple steps."
      benefits={["Free for community members", "Your own business profile page", `Get discovered by ${COMMUNITY_MEMBERS} members`]}
    >
      {/* SignupForm reads ?callbackUrl= with useSearchParams. */}
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthLayout>
  );
}
