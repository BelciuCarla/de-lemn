const IP_WINDOW_MS = 5 * 60 * 1000;
const IP_MAX_ATTEMPTS = 15;

const ACCOUNT_WINDOW_MS = 15 * 60 * 1000;
const ACCOUNT_MAX_ATTEMPTS = 8;

type Bucket = { count: number; resetAt: number };
const attempts = new Map<string, Bucket>();

function consumeBucket(key: string, maxAttempts: number, windowMs: number, now: number) {
  const current = attempts.get(key);
  if (!current || now >= current.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function pruneExpired(now: number) {
  if (attempts.size < 500) return;
  for (const [k, v] of attempts) {
    if (now >= v.resetAt) attempts.delete(k);
  }
}

/** Two-level rate limiter (per IP and per account) against brute-force login attempts. */
export function checkLoginRateLimit(
  ip: string,
  email = "",
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  pruneExpired(now);

  const ipKey = `ip:${ip.trim().toLowerCase() || "unknown"}`;
  const ipResult = consumeBucket(ipKey, IP_MAX_ATTEMPTS, IP_WINDOW_MS, now);
  if (!ipResult.allowed) return ipResult;

  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail) {
    const acctKey = `acct:${cleanEmail}`;
    const acctResult = consumeBucket(acctKey, ACCOUNT_MAX_ATTEMPTS, ACCOUNT_WINDOW_MS, now);
    if (!acctResult.allowed) return acctResult;
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function resetLoginRateLimit(ip: string, email = ""): void {
  attempts.delete(`ip:${ip.trim().toLowerCase() || "unknown"}`);
  const cleanEmail = email.trim().toLowerCase();
  if (cleanEmail) {
    attempts.delete(`acct:${cleanEmail}`);
  }
}
