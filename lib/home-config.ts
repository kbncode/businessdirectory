// Home page settings that are edited in code (no admin screen yet).

// Size of the wider Gurjar Kshatriya Kadiya community. This is NOT the
// number of website accounts (users table), so it isn't read from the
// database. Shown in the hero pill and the stats strip.
export const COMMUNITY_MEMBERS = "900+";

// "Popular:" chips under the home search panel.
//
// - mode "categories": the N main categories with the most approved
//   listings, each linking to /browse?mainCategory=<id>. Always points at
//   real results and updates itself as listings grow.
// - mode "list": a fixed list. Each item searches for `query` on /browse,
//   or goes to `href` if given. Note that search matches whole words in the
//   name/about/products text, so check each term actually returns results.
//
// Example list:
//   { mode: "list", items: [
//     { label: "Financial advisor", query: "financial" },
//     { label: "IT services", href: "/browse?mainCategory=<id>" },
//   ] }
export type PopularSearchesConfig =
  | { mode: "categories"; limit: number }
  | { mode: "list"; items: { label: string; query?: string; href?: string }[] };

export const POPULAR_SEARCHES: PopularSearchesConfig = { mode: "categories", limit: 5 };
