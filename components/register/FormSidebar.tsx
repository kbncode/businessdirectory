"use client";

import { Check, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { BusinessCard, type BusinessCardData } from "@/components/business/BusinessCard";

export interface ProgressItem {
  id: string;
  number: number;
  title: string;
  done: boolean;
  optional: boolean;
}

// Desktop sidebar of the business form: progress through the 7 sections,
// a live preview of the listing card and what happens after submitting.
export function FormSidebar({
  items,
  activeId,
  onJump,
  preview,
  mode,
}: {
  items: ProgressItem[];
  activeId: string | null;
  onJump: (id: string) => void;
  preview: BusinessCardData;
  mode: "create" | "edit" | "owner-edit";
}) {
  const doneCount = items.filter((i) => i.done).length;

  return (
    <div className="flex flex-col gap-6">
      {/* Your progress */}
      <section aria-labelledby="progress-title" className="rounded-[18px] border border-line bg-surface p-6">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="progress-title" className="font-heading text-lg font-semibold text-fg">
            Your progress
          </h2>
          <p className="text-sm font-semibold text-muted" aria-live="polite">
            {doneCount} of {items.length} done
          </p>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-chip bg-line"
          role="progressbar"
          aria-label="Sections completed"
          aria-valuemin={0}
          aria-valuemax={items.length}
          aria-valuenow={doneCount}
        >
          <div
            className="h-full rounded-chip bg-primary transition-[width] duration-slow motion-reduce:transition-none"
            style={{ width: `${(doneCount / items.length) * 100}%` }}
          />
        </div>
        <ol className="mt-4 flex flex-col gap-1">
          {items.map((item) => {
            const active = item.id === activeId;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onJump(item.id)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "focus-ring flex min-h-tap w-full items-center gap-3 rounded-btn px-2 text-left text-sm transition-colors duration-base",
                    active ? "bg-primary-soft font-semibold text-primary-hover" : "text-fg hover:bg-primary-soft/60"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-chip text-[13px] font-semibold",
                      item.done
                        ? "bg-verified text-white"
                        : active
                          ? "border-2 border-primary text-primary-hover"
                          : "border border-[#D9D0C3] text-muted"
                    )}
                    aria-hidden="true"
                  >
                    {item.done ? <Check className="h-4 w-4" strokeWidth={3} /> : item.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    {item.title}
                    {item.optional && <span className="font-normal text-muted"> · optional</span>}
                  </span>
                  <span className="sr-only">{item.done ? ", complete" : ", not complete yet"}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Preview on KBN */}
      <section aria-labelledby="preview-title">
        <h2 id="preview-title" className="mb-3 font-heading text-lg font-semibold text-fg">
          Preview on KBN
        </h2>
        <BusinessCard business={preview} preview />
        <p className="mt-2 text-[13px] text-muted">How your listing card looks in search results.</p>
      </section>

      {/* What happens next? */}
      <section aria-labelledby="next-title" className="rounded-[18px] border border-[#C9DDF5] bg-social-soft p-6">
        <h2 id="next-title" className="flex items-center gap-2 font-heading text-lg font-semibold text-social">
          <Info className="h-5 w-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          What happens next?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-social">
          {mode === "edit"
            ? "Your changes are saved to the listing straight away."
            : // Status is shown on My listings (the dashboard has stats only).
              "An admin reviews your listing before it appears publicly. You'll see its status in My listings."}
        </p>
      </section>
    </div>
  );
}
