import Link from "next/link";
import { ArrowRight, Briefcase, Users, type LucideIcon } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { getActivityMetaIcon } from "@/lib/activity-icons";
import type { HomeActivity } from "@/lib/queries/activities";

// Colours from the brief (docs/home-v2.png). All text pairs pass 4.5:1:
// #9A3412 on #FFF6EE ≈ 6.8, #1F4E8C on #F0F6FF ≈ 7.7, #3F3A35 on either ≈ 10+.
const GROUPS = {
  business: {
    title: "Business Activities",
    icon: Briefcase,
    iconCircle: "bg-primary text-white",
    card: "bg-[#FFF6EE] border-[#F5D7BC]",
    accent: "text-[#9A3412]",
  },
  social: {
    title: "Social Activities",
    icon: Users,
    iconCircle: "bg-social text-white",
    card: "bg-[#F0F6FF] border-[#CFE0F5]",
    accent: "text-[#1F4E8C]",
  },
} as const;

type GroupKey = keyof typeof GROUPS;

interface HomeActivitiesProps {
  business: HomeActivity[];
  social: HomeActivity[];
}

function ActivityColumn({ groupKey, items }: { groupKey: GroupKey; items: HomeActivity[] }) {
  const group = GROUPS[groupKey];
  const GroupIcon: LucideIcon = group.icon;
  const headingId = `home-activities-${groupKey}`;

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-chip ${group.iconCircle}`} aria-hidden="true">
          <GroupIcon className="h-6 w-6" strokeWidth={2} />
        </span>
        <h3 id={headingId} className="font-heading text-xl font-bold text-fg sm:text-2xl">
          {group.title}
        </h3>
      </div>

      <ul aria-labelledby={headingId} className="mt-6 flex flex-col gap-4">
        {items.map((activity) => {
          const MetaIcon = getActivityMetaIcon(activity.metaIcon);
          return (
            <li key={activity.id} className={`rounded-card border p-6 ${group.card}`}>
              <h4 className={`font-heading text-[21px] font-semibold leading-snug ${group.accent}`}>{activity.title}</h4>
              <p className="mt-2 text-[15px] leading-relaxed text-[#3F3A35]">{activity.description}</p>
              {activity.metaLine && (
                <p className={`mt-3 flex items-start gap-2 text-sm font-semibold ${group.accent}`}>
                  <MetaIcon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                  {activity.metaLine}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// "Our Activities" band. Data from the Activity table (admin: /admin/activities).
// A column with no active items is hidden; with none at all the whole
// section is skipped.
export function HomeActivities({ business, social }: HomeActivitiesProps) {
  const columns: { key: GroupKey; items: HomeActivity[] }[] = [
    { key: "business" as const, items: business },
    { key: "social" as const, items: social },
  ].filter((c) => c.items.length > 0);

  if (columns.length === 0) return null;

  return (
    <section
      data-ds
      aria-labelledby="home-activities-title"
      className={`${designFontVariables} bg-surface px-4 py-16 font-text text-fg md:py-20`}
    >
      <div className="mx-auto max-w-page">
        <div className="text-center">
          <h2 id="home-activities-title" className="font-heading text-3xl font-bold text-fg sm:text-4xl">
            Our <span className="text-primary">Activities</span>
          </h2>
          <span className="mx-auto mt-4 block h-1 w-[72px] rounded-chip bg-primary" aria-hidden="true" />
          <p className="mx-auto mt-4 max-w-xl text-base text-muted">
            Building relationships through business networking and social engagement
          </p>
        </div>

        <div
          className={`mt-12 grid gap-12 md:gap-8 ${
            columns.length === 2 ? "md:grid-cols-2" : "mx-auto max-w-2xl"
          }`}
        >
          {columns.map((col) => (
            <ActivityColumn key={col.key} groupKey={col.key} items={col.items} />
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/gallery"
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-btn border border-line bg-surface px-6 text-sm font-semibold text-fg transition-colors duration-base hover:border-primary hover:text-primary"
          >
            See photos in the gallery
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
