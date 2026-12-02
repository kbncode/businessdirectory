"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { hashToken } from "@/lib/tokens";

export type ResetPasswordState = {
  error?: string;
  // The link can't be used any more (expired, already used, or replaced).
  linkInvalid?: boolean;
  fieldErrors?: { password?: string; confirm?: string };
};

export async function resetPasswordAction(
  _prevState: ResetPasswordState,
  formData: FormData
): Promise<ResetPasswordState> {
  const token = String(formData.get("token") || "");
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (!token) return { linkInvalid: true };

  const fieldErrors: NonNullable<ResetPasswordState["fieldErrors"]> = {};
  if (!password) fieldErrors.password = "Create a new password.";
  else if (password.length < 8) fieldErrors.password = "Use at least 8 characters.";
  if (!confirm) fieldErrors.confirm = "Type the new password again.";
  else if (password && confirm !== password) fieldErrors.confirm = "The passwords don't match.";
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  const passwordHash = await hashPassword(password);
  const now = new Date();

  // Claim the token atomically: only one request can flip usedAt from null,
  // so a link can't be used twice even by two simultaneous submits.
  const updated = await prisma.$transaction(async (tx) => {
    const record = await tx.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!record) return false;
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return false;
    await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
    // Any other outstanding links for this account stop working too.
    await tx.passwordResetToken.updateMany({ where: { userId: record.userId, usedAt: null }, data: { usedAt: now } });
    return true;
  });

  if (!updated) return { linkInvalid: true };

  redirect("/login?reset=1");
}
