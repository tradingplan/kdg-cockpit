import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

// Lightweight config used by middleware (edge-compatible, no DB)
export const authConfig: NextAuthConfig = {
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isLoginPage = request.nextUrl.pathname === "/login";
      const isApiAuth = request.nextUrl.pathname.startsWith("/api/auth");
      if (isApiAuth) return true;
      if (isLoggedIn && isLoginPage) return Response.redirect(new URL("/dashboard", request.url));
      if (!isLoggedIn && !isLoginPage) return false;
      return true;
    },
  },
};
