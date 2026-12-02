"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth-viewer";
import { VIEWER_SESSION_COOKIE } from "@/lib/auth-viewer.config";
import { peekRateLimit, rateLimit, rateLimitMessage, getClientIpFromHeaders } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/safe-redirect";

export type LoginState = {
  // Form-level message (shown in the banner at the top of the card).
  error?: string;
  // Per-field messages (shown under the field).
  fieldErrors?: { email?: string; password?: string };
  // Echoed back so the email isn't lost after an error.
  values?: { email?: string; remember?: boolean };
};

// Failed log-ins: 5 per 15 minutes for the same IP + email.
const FAILED_LIMIT = 5;
// All log-in attempts from one IP (any email): a ceiling against
// password spraying across many accounts.
const IP_LIMIT = 20;
const WINDOW_SECONDS = 15 * 60;

const GENERIC_ERROR = "Email or password is incorrect.";

// "Keep me logged in" unticked: re-set the session cookie Auth.js just
// wrote, without an expiry, so it becomes a browser-session cookie. (The
// JWT itself also carries remember=false and expires 12 h after log-in, see
// lib/auth-viewer.config.ts, in case a browser restores session cookies.)
function makeSessionCookieBrowserOnly() {
  const jar = cookies();
  for (const cookie of jar.getAll()) {
    if (cookie.name === VIEWER_SESSION_COOKIE || cookie.name.startsWith(`${VIEWER_SESSION_COOKIE}.`)) {
      jar.set(cookie.name, cookie.value, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      });
    }
  }
}

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const remember = formData.get("remember") === "1";
  // Re-checked here: the hidden field is user input.
  const next = safeNextPath(String(formData.get("next") || ""));
  const values = { email, remember };

  if (!email || !password) {
    return {
      fieldErrors: {
        email: email ? undefined : "Enter your email address.",
        password: password ? undefined : "Enter your password.",
      },
      values,
    };
  }

  const ip = getClientIpFromHeaders();
  const ipLimit = await rateLimit(`login:${ip}`, IP_LIMIT, WINDOW_SECONDS);
  if (!ipLimit.success) return { error: rateLimitMessage(ipLimit), values };

  // Checked before the password, counted only when it turns out wrong.
  const failedKey = `login-failed:${ip}:${email}`;
  const failed = await peekRateLimit(failedKey, FAILED_LIMIT, WINDOW_SECONDS);
  if (!failed.success) return { error: rateLimitMessage(failed), values };

  try {
    await signIn("credentials", { email, password, remember: remember ? "1" : "0", redirect: false });
  } catch (error) {
    if (error instanceof AuthError) {
      await rateLimit(failedKey, FAILED_LIMIT, WINDOW_SECONDS);
      // Same message whether the email or the password was wrong.
      return { error: GENERIC_ERROR, values };
    }
    throw error;
  }

  if (!remember) makeSessionCookieBrowserOnly();
  redirect(next);
}
