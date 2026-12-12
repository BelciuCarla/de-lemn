/**
 * Where customers' reference photos are stored.
 *
 * - supabaseReferenceStorage: production. Uploads to a PRIVATE Supabase Storage bucket and returns
 *   the object path. The admin panel (Person 2) turns a path into a short-lived signed URL with
 *   getReferenceImageUrl(); customers' photos are never public.
 * - inlineReferenceStorage: TEMPORARY fallback for local development when Supabase is not set up.
 *   Returns a data: URL, so nothing is uploaded anywhere.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { EXTENSION } from "@/lib/orders/files";
import type { ReferenceImage, ReferenceImageStorage } from "@/server/orders/types";

export interface SupabaseStorageConfig {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}

export function readSupabaseStorageConfig(env: NodeJS.ProcessEnv = process.env): SupabaseStorageConfig | null {
  const url = env.SUPABASE_URL;
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey, bucket: env.SUPABASE_ORDER_IMAGES_BUCKET || "order-references" };
}

let client: SupabaseClient | null = null;
function supabase(cfg: SupabaseStorageConfig): SupabaseClient {
  // The service-role key bypasses Row Level Security: it must only ever be used on the server.
  return (client ??= createClient(cfg.url, cfg.serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } }));
}

export function supabaseReferenceStorage(cfg: SupabaseStorageConfig): ReferenceImageStorage {
  return {
    async upload(orderCode: string, image: ReferenceImage, index: number): Promise<string> {
      const day = new Date().toISOString().slice(0, 10);
      const path = `${day}/${orderCode}/${index + 1}-${crypto.randomUUID()}.${EXTENSION[image.contentType]}`;
      const { error } = await supabase(cfg)
        .storage.from(cfg.bucket)
        .upload(path, image.bytes, { contentType: image.contentType, upsert: false, cacheControl: "31536000" });
      if (error) throw new Error(`Supabase upload failed: ${error.message}`);
      return path;
    },
    async remove(refs: string[]) {
      if (refs.length) await supabase(cfg).storage.from(cfg.bucket).remove(refs);
    },
  };
}

/** For the admin panel: a link to a private photo that works for `seconds` seconds. */
export async function getReferenceImageUrl(ref: string, seconds = 3600, cfg = readSupabaseStorageConfig()): Promise<string | null> {
  if (ref.startsWith("data:image/")) return ref; // local-development fallback
  if (!cfg) return null;
  const { data, error } = await supabase(cfg).storage.from(cfg.bucket).createSignedUrl(ref, seconds);
  return error ? null : data.signedUrl;
}

export const inlineReferenceStorage: ReferenceImageStorage = {
  async upload(_orderCode: string, image: ReferenceImage): Promise<string> {
    return `data:${image.contentType};base64,${Buffer.from(image.bytes).toString("base64")}`;
  },
};
