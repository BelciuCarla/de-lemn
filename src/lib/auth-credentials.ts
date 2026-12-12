import { randomBytes, scrypt as scryptCb, createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

// Dummy bcrypt hash used to keep response timing consistent when the email does not match.
const DUMMY_BCRYPT_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8c8o1x4kQ4H8K2xQ7b5eF7y9p1Z2mK";
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1, keylen: 64 } as const;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_PASSWORD_LENGTH = 512;

function scryptAsync(password: string, salt: Buffer, keylen: number, options: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function safeEqualText(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}

/** Generates a memory-hard scrypt hash formatted for ADMIN_PASSWORD_HASH. */
export async function hashAdminPasswordScrypt(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scryptAsync(password, salt, SCRYPT_PARAMS.keylen, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
  });
  return `$scrypt$N=${SCRYPT_PARAMS.N},r=${SCRYPT_PARAMS.r},p=${SCRYPT_PARAMS.p}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

async function verifyScryptHash(password: string, encoded: string): Promise<boolean> {
  const parts = encoded.split("$");
  // Expected: ["", "scrypt", "N=16384,r=8,p=1", "<saltHex>", "<hashHex>"]
  if (parts.length !== 5 || parts[1] !== "scrypt") return false;
  const paramMap = Object.fromEntries(
    parts[2].split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k, Number(v)];
    }),
  );
  const N = paramMap.N;
  const r = paramMap.r;
  const p = paramMap.p;
  if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || N < 1024 || r < 1 || p < 1) {
    return false;
  }

  const salt = Buffer.from(parts[3], "hex");
  const expected = Buffer.from(parts[4], "hex");
  if (salt.length < 8 || expected.length < 32) return false;

  const actual = await scryptAsync(password, salt, expected.length, { N, r, p });
  return timingSafeEqual(actual, expected);
}

/** Resolves the admin hash ($scrypt$ or $2a/$2b/$2y) from ADMIN_PASSWORD_HASH_B64 or ADMIN_PASSWORD_HASH. */
export function resolveAdminPasswordHash(env: NodeJS.ProcessEnv = process.env): string | null {
  const b64 = env.ADMIN_PASSWORD_HASH_B64?.trim();
  if (b64) {
    try {
      const decoded = Buffer.from(b64, "base64").toString("utf8").trim();
      if (decoded.startsWith("$scrypt$") || decoded.startsWith("$2")) return decoded;
    } catch {
      return null;
    }
  }
  const raw = env.ADMIN_PASSWORD_HASH?.trim();
  return raw && (raw.startsWith("$scrypt$") || raw.startsWith("$2")) ? raw : null;
}

/** Constant-time check that a session email still matches the configured ADMIN_EMAIL. */
export function isCurrentAdminEmail(
  email: string | null | undefined,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  const candidate = email?.trim().toLowerCase();
  if (!adminEmail || !candidate || candidate.length > MAX_EMAIL_LENGTH) return false;
  return safeEqualText(candidate, adminEmail);
}

/** Verifies the single workshop-owner credentials against environment variables. */
export async function verifyAdminCredentials(
  email: string,
  password: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<boolean> {
  if (!email || !password || email.length > MAX_EMAIL_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return false;
  }
  const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = resolveAdminPasswordHash(env);
  if (!adminEmail || !hash) return false;

  const emailMatches = safeEqualText(email.trim().toLowerCase(), adminEmail);
  if (hash.startsWith("$scrypt$")) {
    const passwordMatches = await verifyScryptHash(password, hash);
    return emailMatches && passwordMatches;
  }

  const passwordMatches = await bcrypt.compare(password, emailMatches ? hash : DUMMY_BCRYPT_HASH);
  return emailMatches && passwordMatches;
}
