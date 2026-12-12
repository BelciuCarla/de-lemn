import "server-only";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isCurrentAdminEmail } from "@/lib/auth-credentials";
import { isSameOriginRequest } from "@/lib/request-origin";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export async function getAdminSession() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin" || !isCurrentAdminEmail(session.user.email)) {
    return null;
  }
  return session;
}

export async function requireAdmin(request?: Request) {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Neautorizat. Autentifică-te ca administrator." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  if (request && !SAFE_METHODS.has(request.method.toUpperCase()) && !isSameOriginRequest(request)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Cerere respinsă (origine invalidă)." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      ),
    };
  }

  return { ok: true as const, session };
}
