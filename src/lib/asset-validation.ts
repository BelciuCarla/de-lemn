export type AssetKind = "image" | "model";

export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PRODUCT_MODEL_BYTES = 25 * 1024 * 1024; // 25 MB

export type AssetValidationResult =
  | { ok: true; contentType: string; ext: string }
  | { ok: false; error: string };

/** Checks magic bytes and size so uploaded product photos and .glb models are validated server-side. */
export function validateAssetBuffer(
  bytes: Uint8Array,
  kind: AssetKind,
  fileName = "",
): AssetValidationResult {
  if (bytes.byteLength === 0) {
    return { ok: false, error: "Fișierul este gol." };
  }

  if (kind === "image") {
    if (bytes.byteLength > MAX_PRODUCT_IMAGE_BYTES) {
      return { ok: false, error: "Imaginea depășește limita de 5 MB." };
    }
    // JPEG: FF D8 FF
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { ok: true, contentType: "image/jpeg", ext: "jpg" };
    }
    // PNG: 89 50 4E 47
    if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      return { ok: true, contentType: "image/png", ext: "png" };
    }
    // WebP: RIFF....WEBP
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return { ok: true, contentType: "image/webp", ext: "webp" };
    }
    return { ok: false, error: "Format de imagine neacceptat. Folosește JPG, PNG sau WebP." };
  }

  // kind === "model" (.glb binary glTF)
  if (bytes.byteLength > MAX_PRODUCT_MODEL_BYTES) {
    return { ok: false, error: "Modelul 3D depășește limita de 25 MB." };
  }
  const hasGlbMagic =
    bytes.length >= 4 && bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
  const hasGlbExt = fileName.toLowerCase().endsWith(".glb");
  if (!hasGlbMagic || !hasGlbExt) {
    return { ok: false, error: "Format 3D neacceptat. Încarcă un fișier .glb valid." };
  }
  return { ok: true, contentType: "model/gltf-binary", ext: "glb" };
}
