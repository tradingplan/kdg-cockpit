import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

// Lightweight config used by middleware (edge-compatible, no DB)
export const authConfig: NextAuthConfig = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  },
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
      const pathname = request.nextUrl.pathname;
      const isLoginPage = pathname === "/login";
      const isLandingPage = pathname === "/";
      const isApiAuth = pathname.startsWith("/api/auth");
      const isPublicPage = ["/termos", "/privacidade", "/cookies"].includes(pathname);
      if (isApiAuth) return true;
      if (isLoggedIn && isLoginPage) return Response.redirect(new URL("/dashboard", request.url));
      if (!isLoggedIn && !isLoginPage && !isLandingPage && !isPublicPage) return false;
      return true;
    },
  },
};
