import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifyAdminCredentials } from "@/lib/auth-credentials";
import { checkLoginRateLimit, resetLoginRateLimit } from "@/lib/rate-limit";

const isProd = process.env.NODE_ENV === "production";

function auditAuth(event: "LOGIN_SUCCESS" | "LOGIN_FAILED" | "RATE_LIMITED" | "HONEYPOT_TRIGGERED", ip: string) {
  const payload = JSON.stringify({ event, ip, ts: new Date().toISOString() });
  if (event === "LOGIN_SUCCESS") {
    console.info(`[auth-audit] ${payload}`);
  } else {
    console.warn(`[auth-audit] ${payload}`);
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 12,
  },
  cookies: {
    sessionToken: {
      name: isProd ? "__Host-authjs.session-token" : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd,
      },
    },
  },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    Credentials({
      name: "Cont administrator",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Parolă", type: "password" },
        company: { label: "Company", type: "text" },
      },
      async authorize(credentials, request) {
        const email = typeof credentials?.email === "string" ? credentials.email : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        const honeypot = typeof credentials?.company === "string" ? credentials.company : "";
        const ip = request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

        if (honeypot.trim().length > 0) {
          auditAuth("HONEYPOT_TRIGGERED", ip);
          return null;
        }

        const limit = checkLoginRateLimit(ip, email);
        if (!limit.allowed) {
          auditAuth("RATE_LIMITED", ip);
          throw new Error("RATE_LIMITED");
        }

        const ok = await verifyAdminCredentials(email, password);
        if (!ok) {
          auditAuth("LOGIN_FAILED", ip);
          return null;
        }

        resetLoginRateLimit(ip, email);
        auditAuth("LOGIN_SUCCESS", ip);
        return {
          id: "markus-admin",
          name: "Markus",
          email: process.env.ADMIN_EMAIL?.trim() || email.trim(),
          role: "admin",
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.role) {
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.role === "string") {
        session.user.role = token.role;
      }
      return session;
    },
  },
});
