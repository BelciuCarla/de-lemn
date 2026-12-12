import { describe, expect, it } from "vitest";
import { engraveFontSize } from "@/lib/engraving";

describe("engraveFontSize", () => {
  it("makes Mică, Medie and Mare clearly different", () => {
    const small = engraveFontSize("board", "Familia Pop", "vibes", "Mică");
    const medium = engraveFontSize("board", "Familia Pop", "vibes", "Medie");
    const large = engraveFontSize("board", "Familia Pop", "vibes", "Mare");
    expect(small).toBeLessThan(medium);
    expect(medium).toBeLessThan(large);
    expect(large / small).toBeGreaterThanOrEqual(1.9);
  });

  it("shrinks long text so it still fits the object", () => {
    const short = engraveFontSize("board", "Ana", "sans", "Mare");
    const long = engraveFontSize("board", "Familia Popescu-Ionescu", "sans", "Mare");
    expect(long).toBeLessThan(short);
    expect(long * 23 * 0.62).toBeLessThanOrEqual(560 + 1);
  });
});
