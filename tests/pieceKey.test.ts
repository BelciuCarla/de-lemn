import { describe, expect, it } from "vitest";
import { pieceKey } from "@/lib/products";

describe("pieceKey", () => {
  it("uses the photo key when the product has a library photo", () => {
    expect(pieceKey({ name: "Orice nume", img: "box" })).toBe("box");
  });

  it("finds the standard piece by name when the admin uploaded its own photo", () => {
    const uploaded = "https://example.supabase.co/storage/v1/object/public/product-assets/images/x.jpg";
    expect(pieceKey({ name: "Cutie pentru amintiri", img: uploaded })).toBe("box");
    expect(pieceKey({ name: "  cutie PENTRU amintiri ", img: uploaded })).toBe("box");
  });

  it("returns nothing for a new product that is not in the standard catalog", () => {
    expect(pieceKey({ name: "Produs nou", img: "https://example.com/a.jpg" })).toBeUndefined();
  });
});
