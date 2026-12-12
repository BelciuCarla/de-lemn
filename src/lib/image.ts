/** Reads an image file and returns a downscaled JPEG data: URL (longest side = max px). */
export function downscaleImage(file: File, max: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.75));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Shrinks a photo before upload: longest side at most `maxDimension` px, re-encoded as JPEG.
 * Keeps the original when it is already small enough. Throws if the browser cannot read the image
 * (e.g. HEIC in browsers that don't support it).
 */
export async function shrinkImageFile(file: File, maxDimension: number, quality = 0.85): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const k = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const alreadySmall = k === 1 && file.size <= 1024 * 1024 && /^image\/(jpeg|png|webp)$/.test(file.type);
    if (alreadySmall) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * k);
    canvas.height = Math.round(bitmap.height * k);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs become white, not black, as JPEG
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob) throw new Error("Could not encode the image");
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, { type: "image/jpeg", lastModified: Date.now() });
  } finally {
    bitmap.close();
  }
}
