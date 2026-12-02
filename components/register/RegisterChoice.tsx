import Link from "next/link";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";

// Where both choices continue to: /register shows signed-in users the
// add-business form directly.
const ADD_BUSINESS_PATH = "/register";
const NEXT = `next=${encodeURIComponent(ADD_BUSINESS_PATH)}`;

const STEPS = [
  { title: "Create your account", text: "Name, email and password.", circle: "bg-primary" },
  { title: "Add business details", text: "Category, city, services, photos and contact.", circle: "bg-navy" },
  { title: "Get verified", text: "The KBN team reviews and approves your listing.", circle: "bg-navy" },
];

// /register for signed-out visitors (docs/register-v2.png): choose to
// create an account or log in, then continue to the add-business form.
export function RegisterChoice() {
  return (
    <div data-ds className={`${designFontVariables} bg-canvas px-4 pb-20 pt-12 font-text text-fg md:pt-14`}>
      <div className="mx-auto max-w-[992px]">
        <header className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center rounded-chip border border-[#F5D7BC] bg-primary-soft px-4 py-1 text-sm font-bold uppercase tracking-[0.04em] text-primary-hover">
            Free for community members
          </p>
          <h1 className="mt-6 font-heading text-[32px] font-bold leading-tight text-fg sm:text-[40px]">
            Register your business
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
            Get your own business page on KBN and be found by {COMMUNITY_MEMBERS} members of the Gurjar Kshatriya
            Kadiya community.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* New to KBN */}
          <section
            aria-labelledby="register-new-title"
            className="relative flex flex-col rounded-panel-sm border-2 border-primary bg-surface p-8"
          >
            <span className="absolute -top-3.5 left-6 rounded-chip bg-primary px-3 py-0.5 text-sm font-bold uppercase tracking-[0.04em] text-white">
              Start here
            </span>
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-card-sm bg-primary-soft text-primary" aria-hidden="true">
              <UserPlus className="h-6 w-6" strokeWidth={2} />
            </span>
            <h2 id="register-new-title" className="mt-5 font-heading text-[22px] font-bold text-fg">
              New to KBN?
            </h2>
            {/* flex-1 keeps both cards' buttons on the same line. */}
            <p className="mb-6 mt-3 flex-1 text-base text-muted">Create a free account, then add your business details.</p>
            <Link
              href={`/signup?${NEXT}`}
              className="focus-ring inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-primary px-6 text-base font-semibold text-white transition-colors duration-base hover:bg-primary-hover"
            >
              Create account
              <ArrowRight className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
            </Link>
          </section>

          {/* Already a member */}
          {/* 1px border + 33px padding = same inner edge as the 2px-bordered card. */}
          <section aria-labelledby="register-login-title" className="flex flex-col rounded-panel-sm border border-line bg-surface p-[33px]">
            <span className="flex h-[52px] w-[52px] items-center justify-center rounded-card-sm bg-social-soft text-social" aria-hidden="true">
              <LogIn className="h-6 w-6" strokeWidth={2} />
            </span>
            <h2 id="register-login-title" className="mt-5 font-heading text-[22px] font-bold text-fg">
              Already have an account?
            </h2>
            <p className="mb-6 mt-3 flex-1 text-base text-muted">Log in and continue registering your business.</p>
            <Link
              href={`/login?${NEXT}`}
              className="focus-ring inline-flex h-[52px] w-full items-center justify-center rounded-[12px] border-2 border-fg bg-surface px-6 text-base font-semibold text-fg transition-colors duration-base hover:bg-fg hover:text-white"
            >
              Log in
            </Link>
          </section>
        </div>

        <section aria-labelledby="register-how-title" className="mt-8 rounded-panel-sm border border-line bg-surface p-8">
          <h2 id="register-how-title" className="text-sm font-bold uppercase tracking-[0.08em] text-muted">
            How it works
          </h2>
          <ol className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-chip font-heading text-base font-bold text-white ${step.circle}`}
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-heading text-[17px] font-semibold text-fg">
                    <span className="sr-only">Step {index + 1}: </span>
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
