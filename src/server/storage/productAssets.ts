import "server-only";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { validateAssetBuffer, type AssetKind } from "@/lib/asset-validation";

export class StorageNotConfiguredError extends Error {
  constructor() {
    super("Serviciul de stocare Supabase nu este configurat în variabilele de mediu.");
  }
}

export function getSupabaseAdminClient() {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function uploadProductAsset(
  file: File,
  kind: AssetKind,
): Promise<{ url: string }> {
  const supabase = getSupabaseAdminClient();
  if (!supabase) {
    throw new StorageNotConfiguredError();
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const validation = validateAssetBuffer(buffer, kind, file.name);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const bucket = process.env.SUPABASE_PRODUCT_ASSETS_BUCKET?.trim() || "product-assets";
  const folder = kind === "model" ? "models" : "images";
  const objectPath = `${folder}/${randomUUID()}.${validation.ext}`;

  const { error } = await supabase.storage.from(bucket).upload(objectPath, buffer, {
    contentType: validation.contentType,
    cacheControl: "31536000",
    upsert: false,
  });

  if (error) {
    throw new Error(`Încărcarea în storage a eșuat: ${error.message}`);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return { url: data.publicUrl };
}
