import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { validateAssetBuffer } from "@/lib/asset-validation";
import {
  hashAdminPasswordScrypt,
  isCurrentAdminEmail,
  MAX_PASSWORD_LENGTH,
  resolveAdminPasswordHash,
  verifyAdminCredentials,
} from "@/lib/auth-credentials";
import { checkLoginRateLimit, resetLoginRateLimit } from "@/lib/rate-limit";
import { isSameOriginRequest } from "@/lib/request-origin";

describe("admin credentials verification", () => {
  const bcryptHash = bcrypt.hashSync("parola-sigura-123", 4);
  const env = {
    ADMIN_EMAIL: "Markus@DeLemn.ro",
    ADMIN_PASSWORD_HASH: bcryptHash,
  } as unknown as NodeJS.ProcessEnv;

  it("accepts matching email (case-insensitive) and bcrypt password", async () => {
    expect(await verifyAdminCredentials("markus@delemn.ro", "parola-sigura-123", env)).toBe(true);
  });

  it("accepts memory-hard scrypt hash", async () => {
    const scryptHash = await hashAdminPasswordScrypt("parola-foarte-lunga-si-sigura-delemn");
    const scryptEnv = {
      ADMIN_EMAIL: "markus@delemn.ro",
      ADMIN_PASSWORD_HASH: scryptHash,
    } as unknown as NodeJS.ProcessEnv;

    expect(scryptHash.startsWith("$scrypt$")).toBe(true);
    expect(await verifyAdminCredentials("markus@delemn.ro", "parola-foarte-lunga-si-sigura-delemn", scryptEnv)).toBe(true);
    expect(await verifyAdminCredentials("markus@delemn.ro", "alta-parola", scryptEnv)).toBe(false);
  });

  it("rejects wrong password or wrong email", async () => {
    expect(await verifyAdminCredentials("markus@delemn.ro", "gresita", env)).toBe(false);
    expect(await verifyAdminCredentials("altul@delemn.ro", "parola-sigura-123", env)).toBe(false);
  });

  it("supports base64-encoded hash", async () => {
    const b64Env = {
      ADMIN_EMAIL: "markus@delemn.ro",
      ADMIN_PASSWORD_HASH_B64: Buffer.from(bcryptHash, "utf8").toString("base64"),
    } as unknown as NodeJS.ProcessEnv;

    expect(resolveAdminPasswordHash(b64Env)).toBe(bcryptHash);
    expect(await verifyAdminCredentials("markus@delemn.ro", "parola-sigura-123", b64Env)).toBe(true);
  });

  it("rejects when environment variables are missing", async () => {
    expect(await verifyAdminCredentials("markus@delemn.ro", "parola-sigura-123", {} as NodeJS.ProcessEnv)).toBe(false);
  });

  it("rejects oversized passwords and validates active admin email", async () => {
    const tooLong = "a".repeat(MAX_PASSWORD_LENGTH + 1);
    expect(await verifyAdminCredentials("markus@delemn.ro", tooLong, env)).toBe(false);
    expect(isCurrentAdminEmail("markus@delemn.ro", env)).toBe(true);
    expect(isCurrentAdminEmail("altul@delemn.ro", env)).toBe(false);
  });
});

describe("two-level login rate limiter", () => {
  it("blocks account after 8 attempts even across different IPs and resets cleanly", () => {
    const email = "markus-test@delemn.ro";
    for (let i = 0; i < 8; i++) {
      const ip = `10.0.0.${i}`;
      resetLoginRateLimit(ip, email);
    }

    for (let i = 0; i < 8; i++) {
      expect(checkLoginRateLimit(`10.0.0.${i}`, email, 1000).allowed).toBe(true);
    }
    const blocked = checkLoginRateLimit("10.0.0.99", email, 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    resetLoginRateLimit("10.0.0.99", email);
    expect(checkLoginRateLimit("10.0.0.99", email, 1000).allowed).toBe(true);
  });

  it("blocks IP after 15 attempts across different emails", () => {
    const ip = "192.168.1.50";
    resetLoginRateLimit(ip);
    for (let i = 0; i < 15; i++) {
      expect(checkLoginRateLimit(ip, `user${i}@exemplu.ro`, 2000).allowed).toBe(true);
    }
    expect(checkLoginRateLimit(ip, "user99@exemplu.ro", 2000).allowed).toBe(false);
  });
});

describe("same-origin anti-CSRF check", () => {
  it("allows same-origin requests and blocks cross-origin requests", () => {
    const sameOriginReq = new Request("https://delemn.ro/api/admin/products", {
      method: "POST",
      headers: { host: "delemn.ro", origin: "https://delemn.ro" },
    });
    const crossOriginReq = new Request("https://delemn.ro/api/admin/products", {
      method: "POST",
      headers: { host: "delemn.ro", origin: "https://evil.example" },
    });

    expect(isSameOriginRequest(sameOriginReq)).toBe(true);
    expect(isSameOriginRequest(crossOriginReq)).toBe(false);
  });
});

describe("asset buffer validation", () => {
  it("accepts valid JPEG, PNG, and GLB headers", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
    const glb = new Uint8Array([0x67, 0x6c, 0x54, 0x46, 0x02, 0x00]);

    expect(validateAssetBuffer(jpeg, "image", "photo.jpg")).toEqual({
      ok: true,
      contentType: "image/jpeg",
      ext: "jpg",
    });
    expect(validateAssetBuffer(png, "image", "photo.png")).toEqual({
      ok: true,
      contentType: "image/png",
      ext: "png",
    });
    expect(validateAssetBuffer(glb, "model", "board.glb")).toEqual({
      ok: true,
      contentType: "model/gltf-binary",
      ext: "glb",
    });
  });

  it("rejects mismatched magic bytes or non-.glb extension", () => {
    const textBytes = new Uint8Array([0x3c, 0x73, 0x76, 0x67]);
    expect(validateAssetBuffer(textBytes, "image", "evil.svg").ok).toBe(false);
    expect(validateAssetBuffer(new Uint8Array([0x67, 0x6c, 0x54, 0x46]), "model", "fake.obj").ok).toBe(false);
  });
});
