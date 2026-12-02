// Where to send someone after logging in / signing up.
//
// Only same-site paths are allowed ("/my-listings", "/register?x=1").
// Anything else — absolute URLs, protocol-relative "//evil.com",
// "/\evil.com", javascript:, control characters — falls back. The auth
// pages themselves are also rejected so a user isn't bounced back to them.

export const DEFAULT_AFTER_LOGIN = "/dashboard";

export function safeNextPath(raw: string | null | undefined, fallback = DEFAULT_AFTER_LOGIN): string {
  if (!raw) return fallback;
  const value = raw.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F]/.test(value)) return fallback;

  let path: string;
  try {
    const base = "http://same-site.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    path = `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
  // Normalising can turn "/./..//evil.com" into "//evil.com" (a different
  // site to the browser), so check the final path again.
  if (path.startsWith("//") || path.startsWith("/\\")) return fallback;

  if (/^\/(login|signup|forgot-password|reset-password)(\/|\?|#|$)/.test(path)) return fallback;
  return path;
}

// The login/sign-up pages accept ?next= (preferred) and the older
// ?callbackUrl= (still used by middleware and existing links).
export function nextParamFrom(params: { get(name: string): string | null }, fallback = DEFAULT_AFTER_LOGIN): string {
  return safeNextPath(params.get("next") ?? params.get("callbackUrl"), fallback);
}

// After sign-up the default next step is "Add business details" (/register).
export const DEFAULT_AFTER_SIGNUP = "/register";
