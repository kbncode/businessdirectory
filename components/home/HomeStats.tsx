import { Building2, MapPin, ShieldCheck, Users, type LucideIcon } from "lucide-react";
import { designFontVariables } from "@/lib/fonts";
import { COMMUNITY_MEMBERS } from "@/lib/home-config";
import type { HomeStats as HomeStatsData } from "@/lib/queries/home-stats";

interface StatItem {
  icon: LucideIcon;
  value: string;
  label: string;
  // Tinted square behind the icon, from the design tokens.
  tint: string;
}

// Stats strip under the search panel (docs/home-v2.png).
// 1 column on mobile, 2 on tablet, 4 on desktop.
export function HomeStats({ stats }: { stats: HomeStatsData }) {
  const items: StatItem[] = [
    { icon: Users, value: COMMUNITY_MEMBERS, label: "Community members", tint: "bg-primary-soft text-primary" },
    {
      icon: Building2,
      value: stats.approvedBusinesses.toLocaleString("en-IN"),
      label: "Registered businesses",
      tint: "bg-social-soft text-social",
    },
    {
      icon: MapPin,
      value: stats.citiesCovered.toLocaleString("en-IN"),
      label: "Cities covered",
      tint: "bg-navy/10 text-navy",
    },
    { icon: ShieldCheck, value: "Verified", label: "Community-approved listings", tint: "bg-verified-soft text-verified" },
  ];

  return (
    <section data-ds aria-label="KBN in numbers" className={`${designFontVariables} px-4 py-12 font-text text-fg`}>
      <ul className="mx-auto grid max-w-[1040px] grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-4">
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-card-sm ${item.tint}`}>
              <item.icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-2xl font-bold leading-tight text-fg">{item.value}</p>
              <p className="text-sm text-muted">{item.label}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
