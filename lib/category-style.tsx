import {
  Anchor,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  Camera,
  Car,
  Castle,
  Church,
  Clapperboard,
  Factory,
  Gem,
  Globe,
  GraduationCap,
  Hammer,
  HandHeart,
  HeartPulse,
  Home,
  IndianRupee,
  Landmark,
  Laptop,
  Leaf,
  MapPin,
  Monitor,
  Mountain,
  Package,
  Palette,
  Plane,
  Radio,
  Scale,
  Sailboat,
  Scissors,
  Ship,
  Shirt,
  ShoppingBag,
  Sprout,
  Stethoscope,
  Store,
  Sun,
  TrainFront,
  TreePalm,
  Trophy,
  Truck,
  Users,
  Utensils,
  Waves,
  Wheat,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

// Icon and colour for main categories (home page cards, /browse, the
// business form) and icons for cities (home "Browse by city" cards).
//
// Admins pick them in Master Data (BusinessMainCategory.icon / .color,
// City.icon) with the pickers in components/admin/. Only keys from the two
// lists below are accepted, so the stored value can never point at an icon
// or class that doesn't exist. When a field is empty, or holds an unknown
// key, the keyword fallback map at the bottom decides.

// ---------- Icons (kebab-case Lucide names) ----------
// A fixed list rather than all of Lucide, so the page bundle only carries
// these icons. Add one here to make it selectable in admin.
export const CATEGORY_ICONS = {
  sprout: Sprout,
  wheat: Wheat,
  leaf: Leaf,
  "building-2": Building2,
  building: Building,
  home: Home,
  hammer: Hammer,
  wrench: Wrench,
  "graduation-cap": GraduationCap,
  "book-open": BookOpen,
  zap: Zap,
  globe: Globe,
  "indian-rupee": IndianRupee,
  landmark: Landmark,
  scale: Scale,
  "heart-pulse": HeartPulse,
  stethoscope: Stethoscope,
  plane: Plane,
  utensils: Utensils,
  package: Package,
  truck: Truck,
  car: Car,
  monitor: Monitor,
  laptop: Laptop,
  radio: Radio,
  factory: Factory,
  briefcase: Briefcase,
  "shopping-bag": ShoppingBag,
  store: Store,
  shirt: Shirt,
  gem: Gem,
  clapperboard: Clapperboard,
  camera: Camera,
  palette: Palette,
  "hand-heart": HandHeart,
  users: Users,
  scissors: Scissors,
  trophy: Trophy,
  // Places (mainly for cities)
  "map-pin": MapPin,
  castle: Castle,
  church: Church,
  mountain: Mountain,
  waves: Waves,
  anchor: Anchor,
  ship: Ship,
  sailboat: Sailboat,
  "train-front": TrainFront,
  "tree-palm": TreePalm,
  sun: Sun,
} satisfies Record<string, LucideIcon>;

export type CategoryIconKey = keyof typeof CATEGORY_ICONS;

// ---------- Colours ----------
// Tint background + icon colour. Full class strings so Tailwind keeps them.
// Icons are -700 on -50/-100, which stays above 3:1 (WCAG for icons).
export const CATEGORY_COLORS = {
  green: "bg-green-50 text-green-700",
  emerald: "bg-emerald-50 text-emerald-700",
  teal: "bg-teal-50 text-teal-700",
  cyan: "bg-cyan-50 text-cyan-700",
  sky: "bg-sky-50 text-sky-700",
  blue: "bg-blue-50 text-blue-700",
  indigo: "bg-indigo-50 text-indigo-700",
  violet: "bg-violet-50 text-violet-700",
  purple: "bg-purple-50 text-purple-700",
  fuchsia: "bg-fuchsia-50 text-fuchsia-700",
  pink: "bg-pink-50 text-pink-700",
  rose: "bg-rose-50 text-rose-700",
  red: "bg-red-50 text-red-700",
  orange: "bg-orange-50 text-orange-700",
  amber: "bg-amber-50 text-amber-700",
  yellow: "bg-yellow-50 text-yellow-700",
  lime: "bg-lime-50 text-lime-700",
  // "stone" is taken by a legacy single-colour token in tailwind.config.ts,
  // so Tailwind's stone-100/700 shades don't exist; neutral is the same look.
  stone: "bg-neutral-100 text-neutral-700",
  slate: "bg-slate-100 text-slate-700",
} as const;

export type CategoryColorKey = keyof typeof CATEGORY_COLORS;

// Solid dot per colour (e.g. the /browse category filter). -600 shades
// stay above 3:1 against white, as WCAG asks for meaningful graphics.
export const CATEGORY_DOTS: Record<CategoryColorKey, string> = {
  green: "bg-green-600",
  emerald: "bg-emerald-600",
  teal: "bg-teal-600",
  cyan: "bg-cyan-600",
  sky: "bg-sky-600",
  blue: "bg-blue-600",
  indigo: "bg-indigo-600",
  violet: "bg-violet-600",
  purple: "bg-purple-600",
  fuchsia: "bg-fuchsia-600",
  pink: "bg-pink-600",
  rose: "bg-rose-600",
  red: "bg-red-600",
  orange: "bg-orange-600",
  amber: "bg-amber-600",
  yellow: "bg-yellow-600",
  lime: "bg-lime-600",
  stone: "bg-neutral-600",
  slate: "bg-slate-600",
};

export function isCategoryIconKey(value: unknown): value is CategoryIconKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(CATEGORY_ICONS, value);
}

// Icon by stored key, or null for an empty/unknown key. Never renders an
// arbitrary string: only keys of CATEGORY_ICONS resolve.
export function iconForKey(value: unknown): LucideIcon | null {
  return isCategoryIconKey(value) ? CATEGORY_ICONS[value] : null;
}

export function isCategoryColorKey(value: unknown): value is CategoryColorKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(CATEGORY_COLORS, value);
}

// ---------- Fallback by name ----------
// First rule whose keyword appears in the category name wins. `label` is a
// shorter display name so long names fit the card in two lines (the full
// name is still used as the link's title).
interface FallbackRule {
  keyword: string;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  label?: string;
  // Very short name for compact UI such as the /browse category chips.
  short?: string;
}

const FALLBACK_RULES: FallbackRule[] = [
  { keyword: "agriculture", icon: "sprout", color: "green", label: "Agriculture & Allied", short: "Agriculture" },
  { keyword: "construction", icon: "building-2", color: "amber", short: "Construction" },
  { keyword: "education", icon: "graduation-cap", color: "sky", short: "Education" },
  { keyword: "energy", icon: "zap", color: "yellow", short: "Energy" },
  { keyword: "environmental", icon: "globe", color: "emerald", short: "Environmental" },
  { keyword: "financial", icon: "indian-rupee", color: "orange", short: "Financial Services" },
  { keyword: "government", icon: "landmark", color: "slate", short: "Government" },
  { keyword: "healthcare", icon: "heart-pulse", color: "rose", label: "Healthcare & Medical", short: "Healthcare" },
  { keyword: "hospitality", icon: "plane", color: "pink", short: "Hospitality" },
  { keyword: "import", icon: "package", color: "teal", short: "Import & Export" },
  { keyword: "information technology", icon: "monitor", color: "indigo", label: "Information Technology", short: "IT & Software" },
  { keyword: "manufacturing", icon: "factory", color: "stone", short: "Manufacturing" },
  { keyword: "professional", icon: "briefcase", color: "purple", short: "Professional Services" },
  { keyword: "retail", icon: "shopping-bag", color: "orange", short: "Retail" },
  // Not in the design, but in the database:
  { keyword: "media", icon: "clapperboard", color: "fuchsia", short: "Media" },
  { keyword: "non-profit", icon: "hand-heart", color: "red", label: "Non-Profit & Social", short: "Non-Profit" },
  { keyword: "personal", icon: "scissors", color: "violet", short: "Personal Services" },
  { keyword: "sports", icon: "trophy", color: "lime", short: "Sports" },
  { keyword: "telecom", icon: "radio", color: "cyan", short: "Telecom" },
  { keyword: "transport", icon: "truck", color: "blue", short: "Transport" },
];

const DEFAULT_STYLE = { icon: "store", color: "orange" } as const;

export interface CategoryStyle {
  Icon: LucideIcon;
  iconKey: CategoryIconKey;
  colorKey: CategoryColorKey;
  tileClass: string;
  label: string;
  // Shortest display name (falls back to label).
  shortLabel: string;
}

export function resolveCategoryStyle(category: {
  name: string;
  icon?: string | null;
  color?: string | null;
}): CategoryStyle {
  const lower = category.name.toLowerCase();
  const rule = FALLBACK_RULES.find((r) => lower.includes(r.keyword));

  const iconKey: CategoryIconKey = isCategoryIconKey(category.icon)
    ? category.icon
    : (rule?.icon ?? DEFAULT_STYLE.icon);
  const colorKey: CategoryColorKey = isCategoryColorKey(category.color)
    ? category.color
    : (rule?.color ?? DEFAULT_STYLE.color);

  return {
    Icon: CATEGORY_ICONS[iconKey],
    iconKey,
    colorKey,
    tileClass: CATEGORY_COLORS[colorKey],
    label: rule?.label ?? category.name,
    shortLabel: rule?.short ?? rule?.label ?? category.name,
  };
}
