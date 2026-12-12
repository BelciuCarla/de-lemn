/** Verifies that mutating requests originate from the same host/site (defense-in-depth anti-CSRF). */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");

  if (!origin && !referer) {
    // Allow non-browser / server-to-server calls without Origin/Referer only when Host is absent or in tests;
    // browser fetch() on same-origin mutations always sends Origin.
    return !host;
  }

  const candidate = origin || referer;
  if (!candidate) return false;

  try {
    const candidateHost = new URL(candidate).host.toLowerCase();
    if (host && candidateHost === host.toLowerCase()) {
      return true;
    }
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (siteUrl && candidateHost === new URL(siteUrl).host.toLowerCase()) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
