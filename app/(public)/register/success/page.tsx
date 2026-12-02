import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CircleCheck, List } from "lucide-react";
import { BusinessFormLayout } from "@/components/register/BusinessFormLayout";

export const metadata: Metadata = {
  title: "Listing submitted",
  robots: { index: false },
};

// Step 3 of 3, shown after a successful "Submit for review".
export default function RegisterSuccessPage() {
  return (
    <BusinessFormLayout
      step={3}
      title="Thanks! Your listing is under review"
      intro="An admin reviews every listing before it appears publicly. We'll email you when it's approved, and you can follow its status in My listings."
    >
      <section className="max-w-3xl rounded-[18px] border border-line bg-surface p-[18px] sm:p-[28px]">
        <div className="flex gap-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-verified-soft text-verified" aria-hidden="true">
            <CircleCheck className="h-5 w-5" strokeWidth={2} />
          </span>
          <div>
            <h2 className="font-heading text-xl font-semibold text-fg">Submitted for review</h2>
            <p className="mt-1 text-sm text-muted">
              Your listing stays hidden from the directory until it&apos;s approved.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn bg-primary px-6 font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
          >
            Go to dashboard
            <ArrowRight className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
          </Link>
          <Link
            href="/my-listings"
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn border border-line bg-surface px-6 font-semibold text-fg transition-colors duration-base hover:border-primary hover:text-primary"
          >
            <List className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            View my listings
          </Link>
        </div>
      </section>
    </BusinessFormLayout>
  );
}
