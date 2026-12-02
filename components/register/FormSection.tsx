import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Numbered card for one part of the business form: white, 1px #EAE3D9
// border, 18px radius, 28px padding (18px on phones), 40px icon tile,
// "1. Business basics" title (Poppins 600, 20px) and a one-line description.
export function FormSection({
  id,
  number,
  title,
  description,
  icon: Icon,
  children,
}: {
  id: string;
  number: number;
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  const titleId = `${id}-title`;
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="rounded-[18px] border border-line bg-surface p-[18px] sm:p-[28px]"
    >
      <div className="mb-6 flex items-start gap-4">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-primary-soft text-primary-hover"
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2 id={titleId} className="font-heading text-xl font-semibold leading-snug text-fg">
            {number}. {title}
          </h2>
          <p className="mt-1 text-sm text-muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

// Responsive field grid: as many ≥240px columns as fit, 18px row / 20px
// column gap. `narrow` lowers the minimum to 200px so a row of three fits
// the form column on desktop. A field spanning the full width uses FULL_ROW.
export function FieldGrid({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return (
    <div
      className={`grid gap-x-5 gap-y-[18px] ${
        narrow
          ? "[grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))]"
          : "[grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]"
      }`}
    >
      {children}
    </div>
  );
}

export const FULL_ROW = "col-span-full";
