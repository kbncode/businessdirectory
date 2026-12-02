import type { NextAuthConfig } from "next-auth";

// Edge-safe base config (no Prisma, no providers) shared by the full
// Node config (lib/auth-viewer.ts) and the middleware's lightweight
// session check. Keeping Prisma out of this file is what lets it run
// in the Edge middleware runtime.
export const VIEWER_SESSION_COOKIE = "kbn-viewer-session";

// "Keep me logged in" ticked: the cookie and JWT last 30 days.
export const REMEMBER_ME_SECONDS = 30 * 24 * 60 * 60;
// Unticked: a browser-session cookie (set in app/(auth)/login/actions.ts),
// and the token stops working this long after log-in even if a browser
// restores the cookie.
export const SHORT_SESSION_SECONDS = 12 * 60 * 60;

export const viewerAuthConfig: NextAuthConfig = {
  session: { strategy: "jwt", maxAge: REMEMBER_ME_SECONDS },
  basePath: "/api/auth/viewer",
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  cookies: {
    sessionToken: {
      name: VIEWER_SESSION_COOKIE,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.email = user.email;
        // Set by authorize() in lib/auth-viewer.ts from the log-in form.
        token.remember = (user as { remember?: boolean }).remember !== false;
        token.loginAt = Math.floor(Date.now() / 1000);
      }
      // Short sessions end SHORT_SESSION_SECONDS after log-in. Runs in the
      // middleware too, so protected pages stop accepting the token.
      if (token.remember === false && typeof token.loginAt === "number") {
        if (Math.floor(Date.now() / 1000) - token.loginAt > SHORT_SESSION_SECONDS) return null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId as string;
        session.user.email = token.email as string;
      }
      return session;
    },
  },
  providers: [],
};
