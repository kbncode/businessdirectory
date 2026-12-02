// Password reset links: valid for 1 hour, usable once, and only the newest
// link for an account works (asking for a new link cancels older ones).
// Only a SHA-256 hash of the token is stored (lib/tokens.ts).

import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

export const RESET_LINK_TTL_MS = 60 * 60 * 1000;

// A token that can still be used: exists, not used, not expired.
export async function findUsableResetToken(token: string) {
  if (!token) return null;
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!record || record.usedAt || record.expiresAt <= new Date()) return null;
  return record;
}

// Before issuing a new link: cancel every unused link for this user.
export async function cancelOpenResetTokens(userId: string) {
  await prisma.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
}

