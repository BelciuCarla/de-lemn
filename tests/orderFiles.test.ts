import { describe, expect, it } from "vitest";
import { checkReferenceFile, checkReferenceFileSet, FILE_LIMITS, FILE_MESSAGES, sniffImageType } from "@/lib/orders/files";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const WEBP = new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")]);
const EXE = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);

describe("sniffImageType", () => {
  it("recognises JPEG, PNG and WEBP by their content", () => {
    expect(sniffImageType(JPEG)).toBe("image/jpeg");
    expect(sniffImageType(PNG)).toBe("image/png");
    expect(sniffImageType(WEBP)).toBe("image/webp");
  });
  it("rejects anything else, whatever its name", () => {
    expect(sniffImageType(EXE)).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe("checkReferenceFile", () => {
  it("accepts a normal photo", () => expect(checkReferenceFile({ type: "image/jpeg", size: 300_000 })).toBeNull());
  it("rejects other types (e.g. HEIC, PDF)", () => {
    expect(checkReferenceFile({ type: "image/heic", size: 1000 })).toBe(FILE_MESSAGES.type);
    expect(checkReferenceFile({ type: "application/pdf", size: 1000 })).toBe(FILE_MESSAGES.type);
  });
  it("rejects a photo that is too big", () => {
    expect(checkReferenceFile({ type: "image/png", size: FILE_LIMITS.maxFileBytes + 1 })).toBe(FILE_MESSAGES.tooBig);
  });
  it("rejects an empty file", () => expect(checkReferenceFile({ type: "image/png", size: 0 })).toBe(FILE_MESSAGES.unreadable));
});

describe("checkReferenceFileSet", () => {
  const photo = { type: "image/jpeg", size: 400_000 };
  it("accepts up to the maximum number of photos", () => {
    expect(checkReferenceFileSet(Array(FILE_LIMITS.maxFiles).fill(photo))).toBeNull();
  });
  it("rejects too many photos", () => {
    expect(checkReferenceFileSet(Array(FILE_LIMITS.maxFiles + 1).fill(photo))).toBe(FILE_MESSAGES.tooMany);
  });
  it("rejects photos that are too big together", () => {
    const big = { type: "image/jpeg", size: 1_500_000 };
    expect(checkReferenceFileSet([big, big, big])).toBe(FILE_MESSAGES.totalTooBig);
  });
});
