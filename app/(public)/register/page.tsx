import type { Metadata } from "next";
import { getViewerSession } from "@/lib/auth";
import { getBusinessFormOptions } from "@/lib/business-form-options";
import { RegisterChoice } from "@/components/register/RegisterChoice";
import { BusinessFormLayout } from "@/components/register/BusinessFormLayout";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = {
  title: "Register your business",
  description: `Get your own business page on KBN and be found by ${COMMUNITY_MEMBERS} members of the Gurjar Kshatriya Kadiya community. Free for community members.`,
};

// Every "Register your business" button links here.
// - Signed out: choose "Create account" or "Log in" (both come back here).
// - Signed in: straight to the add-business form.
export default async function RegisterPage() {
  const session = await getViewerSession();

  if (!session?.user) {
    return <RegisterChoice />;
  }

  // Every choice field's options, from Master Data (cached).
  const options = await getBusinessFormOptions();

  return (
    <BusinessFormLayout
      step={2}
      title="Add your business details"
      intro="Fill in the sections below. Fields marked * are required. An admin reviews every listing before it appears publicly."
    >
      <RegisterForm options={options} />
    </BusinessFormLayout>
  );
}
