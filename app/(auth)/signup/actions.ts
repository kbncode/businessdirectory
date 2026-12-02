"use server";

import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { signIn } from "@/lib/auth-viewer";
import { rateLimit, rateLimitMessage, getClientIpFromHeaders } from "@/lib/rate-limit";
import { safeNextPath, DEFAULT_AFTER_SIGNUP } from "@/lib/safe-redirect";

export type SignupState = {
  // Form-level message (shown in the banner at the top of the card).
  error?: string;
  // Per-field messages (shown under the field).
  fieldErrors?: { name?: string; email?: string; password?: string };
  // Echoed back so typed values aren't lost after an error (never the password).
  values?: { name?: string; email?: string };
  // The email belongs to an existing account (the form adds "Log in instead").
  emailTaken?: boolean;
};

const HONEYPOT_FIELD = "website_url";

export async function signupAction(_prevState: SignupState, formData: FormData): Promise<SignupState> {
  const ip = getClientIpFromHeaders();
  // Re-checked here: the hidden field is user input.
  // Default next step after sign-up: step 2, "Add business details".
  const callbackUrl = safeNextPath(String(formData.get("next") || formData.get("callbackUrl") || ""), DEFAULT_AFTER_SIGNUP);

  const honeypot = String(formData.get(HONEYPOT_FIELD) || "").trim();
  if (honeypot) {
    console.warn(`Honeypot triggered on signup from IP ${ip}: ${HONEYPOT_FIELD}="${honeypot}"`);
    // Fake success — no account is created, but the bot sees the same
    // outcome a real signup would produce.
    redirect(callbackUrl);
  }

  const limit = await rateLimit(`signup:${ip}`, 5, 60 * 60);
  if (!limit.success) {
    return { error: rateLimitMessage(limit) };
  }

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const name = String(formData.get("name") || "").trim();

  const values = { name, email };
  const fieldErrors: NonNullable<SignupState["fieldErrors"]> = {};
  if (!name) fieldErrors.name = "Enter your full name.";
  if (!email) fieldErrors.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = "Enter a valid email address, like you@example.com.";
  if (!password) fieldErrors.password = "Create a password.";
  else if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return {
      fieldErrors: { email: "This email is already registered." },
      emailTaken: true,
      values,
    };
  }

  const passwordHash = await hashPassword(password);
  await prisma.user.create({ data: { email, name, passwordHash } });

  try {
    await signIn("credentials", { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created, but automatic sign-in failed. Please log in.", values };
    }
    throw error;
  }

  return {};
}
