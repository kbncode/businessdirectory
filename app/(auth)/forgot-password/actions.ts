"use server";

import { prisma } from "@/lib/prisma";
import { generateResetToken } from "@/lib/tokens";
import { rateLimit, rateLimitMessage, getClientIpFromHeaders } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";
import { RESET_LINK_TTL_MS, cancelOpenResetTokens } from "@/lib/password-reset";
import PasswordReset from "@/emails/PasswordReset";

export type ForgotPasswordState = {
  // The same success text for every valid email, registered or not.
  sent?: boolean;
  error?: string;
  fieldErrors?: { email?: string };
  values?: { email?: string };
};

const HONEYPOT_FIELD = "website_url";

export async function forgotPasswordAction(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const ip = getClientIpFromHeaders();
  const email = String(formData.get("email") || "").trim().toLowerCase();

  const honeypot = String(formData.get(HONEYPOT_FIELD) || "").trim();
  if (honeypot) {
    console.warn(`Honeypot triggered on forgot-password from IP ${ip}: ${HONEYPOT_FIELD}="${honeypot}"`);
    return { sent: true };
  }

  if (!email) return { fieldErrors: { email: "Enter your email address." } };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { fieldErrors: { email: "Enter a valid email address, like you@example.com." }, values: { email } };
  }

  const limit = await rateLimit(`forgot-password:${ip}`, 5, 60 * 60);
  if (!limit.success) return { error: rateLimitMessage(limit), values: { email } };

  const user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    // Only the newest link works: cancel any earlier unused ones first.
    await cancelOpenResetTokens(user.id);

    const { token, tokenHash } = generateResetToken();
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + RESET_LINK_TTL_MS) },
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${baseUrl}/reset-password?token=${token}`;

    try {
      await sendEmail(email, "Reset your KBN Business Directory password", PasswordReset({ resetUrl }));
    } catch (emailError) {
      console.error(`Failed to send PasswordReset email to ${email}:`, emailError);
    }
  }

  // Identical response whether or not the account exists.
  return { sent: true };
}
