import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import crypto from "crypto";
import { prisma } from "./db";
import { authConfig } from "./auth.config";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      authorization: {
        params: {
          scope:
            "openid email profile https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/drive",
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email as string;
        const password = credentials.password as string;

        // 1. Verify email
        if (email !== process.env.ALLOWED_EMAIL) {
          return null;
        }

        // 2. Verify password securely using SHA-256 and timingSafeEqual
        const adminHash = process.env.ADMIN_PASSWORD_HASH;
        if (!adminHash) {
          console.warn("ADMIN_PASSWORD_HASH is not defined in environment variables.");
          return null;
        }

        const inputHash = crypto.createHash("sha256").update(password).digest("hex");
        const inputBuffer = Buffer.from(inputHash, "hex");
        const adminBuffer = Buffer.from(adminHash, "hex");

        if (inputBuffer.length !== adminBuffer.length || !crypto.timingSafeEqual(inputBuffer, adminBuffer)) {
          return null;
        }

        // 3. Find or create the user in the database
        try {
          let user = await prisma.user.findUnique({
            where: { email },
          });

          if (!user) {
            user = await prisma.user.create({
              data: {
                email,
                name: "Administrador",
                role: "ADMIN",
              },
            });
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            clientId: user.clientId,
          } as any;
        } catch (error) {
          console.error("Error in credentials authorize database operations:", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    signIn({ user }) {
      return user.email === process.env.ALLOWED_EMAIL;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        
        let role = (user as any).role;
        let clientId = (user as any).clientId;
        
        // Safeguard: Ensure administrator has ADMIN role in DB and session
        if (user.email === process.env.ALLOWED_EMAIL && role !== "ADMIN") {
          role = "ADMIN";
          await prisma.user.update({
            where: { id: user.id },
            data: { role: "ADMIN" },
          });
        }
        
        token.role = role;
        token.clientId = clientId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as any).role = token.role;
        (session.user as any).clientId = token.clientId;
      }
      return session;
    },
  },
});

