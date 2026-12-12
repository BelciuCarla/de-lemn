/**
 * Rules for the customer's reference photos, shared by the browser and the server.
 *
 * The browser shrinks every photo (longest side 1600 px, JPEG) before sending, so a normal
 * request stays far below the 4.5 MB request limit of serverless hosts such as Vercel.
 */

export const REFERENCE_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ReferenceImageType = (typeof REFERENCE_IMAGE_TYPES)[number];

export const FILE_LIMITS = {
  maxFiles: 6,
  /** A photo the visitor picks may be large; it is shrunk before upload. */
  maxPickedBytes: 20 * 1024 * 1024,
  /** Size of one photo as sent to the server (after shrinking). */
  maxFileBytes: 3 * 1024 * 1024,
  /** All photos of one request together. */
  maxTotalBytes: 4 * 1024 * 1024,
  /** Longest side after shrinking, in pixels. */
  maxDimension: 1600,
} as const;

export const EXTENSION: Record<ReferenceImageType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const FILE_MESSAGES = {
  tooMany: `Poți atașa cel mult ${FILE_LIMITS.maxFiles} poze.`,
  type: "Folosește poze JPG, PNG sau WEBP.",
  tooBig: "Poza e prea mare. Încearcă o poză mai mică.",
  totalTooBig: "Pozele împreună sunt prea mari. Trimite mai puține poze.",
  unreadable: "Nu am putut citi poza. Încearcă altă poză.",
} as const;

const MB = (b: number) => `${Math.round((b / 1024 / 1024) * 10) / 10} MB`;
export const describeLimits = () =>
  `Cel mult ${FILE_LIMITS.maxFiles} poze JPG, PNG sau WEBP. Le micșorăm automat înainte de trimitere (maxim ${MB(FILE_LIMITS.maxTotalBytes)} în total).`;

export const isReferenceImageType = (type: string): type is ReferenceImageType => (REFERENCE_IMAGE_TYPES as readonly string[]).includes(type);

/** Checks one file as it will be sent to the server. Returns an error message, or null if it is fine. */
export function checkReferenceFile(file: { type: string; size: number }): string | null {
  if (!isReferenceImageType(file.type)) return FILE_MESSAGES.type;
  if (file.size <= 0) return FILE_MESSAGES.unreadable;
  if (file.size > FILE_LIMITS.maxFileBytes) return FILE_MESSAGES.tooBig;
  return null;
}

/** Checks the whole set of files of one request. */
export function checkReferenceFileSet(files: { type: string; size: number }[]): string | null {
  if (files.length > FILE_LIMITS.maxFiles) return FILE_MESSAGES.tooMany;
  for (const f of files) {
    const err = checkReferenceFile(f);
    if (err) return err;
  }
  const total = files.reduce((s, f) => s + f.size, 0);
  if (total > FILE_LIMITS.maxTotalBytes) return FILE_MESSAGES.totalTooBig;
  return null;
}

/**
 * Reads the first bytes of a file and says what image it really is.
 * The server uses this so a renamed file (e.g. a .exe called photo.jpg) is rejected.
 */
export function sniffImageType(bytes: Uint8Array): ReferenceImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "image/png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}
