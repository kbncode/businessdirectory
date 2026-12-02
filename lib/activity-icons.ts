import {
  Award,
  CalendarDays,
  Clock,
  Handshake,
  Heart,
  Lightbulb,
  MapPin,
  Megaphone,
  Mic,
  Star,
  Target,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

// Small icons for an activity's meta line ("2 hours of focused networking
// every week"). Admins pick a key; only these are accepted, so a stored
// value always maps to a real icon. Add one here to make it selectable.
export const ACTIVITY_META_ICONS = {
  clock: Clock,
  calendar: CalendarDays,
  "map-pin": MapPin,
  user: UserRound,
  users: Users,
  handshake: Handshake,
  heart: Heart,
  trophy: Trophy,
  award: Award,
  star: Star,
  mic: Mic,
  megaphone: Megaphone,
  lightbulb: Lightbulb,
  target: Target,
} satisfies Record<string, LucideIcon>;

export type ActivityMetaIconKey = keyof typeof ACTIVITY_META_ICONS;

export const DEFAULT_ACTIVITY_META_ICON: ActivityMetaIconKey = "star";

export function isActivityMetaIconKey(value: unknown): value is ActivityMetaIconKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(ACTIVITY_META_ICONS, value);
}

export function getActivityMetaIcon(key: string | null | undefined): LucideIcon {
  return isActivityMetaIconKey(key) ? ACTIVITY_META_ICONS[key] : ACTIVITY_META_ICONS[DEFAULT_ACTIVITY_META_ICON];
}
