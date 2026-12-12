import { NextResponse } from "next/server";
import type { AssetKind } from "@/lib/asset-validation";
import { requireAdmin } from "@/server/auth/requireAdmin";
import { StorageNotConfiguredError, uploadProductAsset } from "@/server/storage/productAssets";

export async function POST(request: Request) {
  const authResult = await requireAdmin(request);
  if (!authResult.ok) return authResult.response;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kindRaw = formData.get("kind");
    const kind: AssetKind = kindRaw === "model" ? "model" : "image";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Lipsește fișierul de încărcat." }, { status: 400 });
    }

    const result = await uploadProductAsset(file, kind);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof StorageNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const message = err instanceof Error ? err.message : "Nu am putut încărca fișierul.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
