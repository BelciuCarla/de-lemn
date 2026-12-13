import { describe, expect, it } from "vitest";
import { firstFieldErrors, ORDER_LIMITS, orderFieldsSchema } from "@/lib/orders/schema";

const valid = { name: "Ana", contact: "ana@exemplu.ro", productType: "Iesle din lemn", size: "", message: "" };

describe("orderFieldsSchema", () => {
  it("accepts a complete request and trims the values", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, name: "  Ana  ", size: " 40 × 25 cm " });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.name).toBe("Ana");
      expect(r.data.size).toBe("40 × 25 cm");
    }
  });

  it("accepts a phone number as contact", () => {
    expect(orderFieldsSchema.safeParse({ ...valid, contact: "0744 123 456" }).success).toBe(true);
  });

  it("requires a name (spaces only do not count)", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, name: "   " });
    expect(r.success).toBe(false);
    if (!r.success) expect(firstFieldErrors(r.error).name).toBe("Scrie-ne numele tău.");
  });

  it("rejects a contact that is neither email nor phone", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, contact: "abc" });
    expect(r.success).toBe(false);
    if (!r.success) expect(firstFieldErrors(r.error).contact).toMatch(/email valid/);
  });

  it("rejects a product choice that is empty", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, productType: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(firstFieldErrors(r.error).productType).toBeDefined();
  });

  it("limits the length of the details", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, message: "x".repeat(ORDER_LIMITS.message + 1) });
    expect(r.success).toBe(false);
    if (!r.success) expect(firstFieldErrors(r.error).message).toMatch(/cel mult/);
  });

  it("reports one message per field", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, name: "", contact: "" });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(firstFieldErrors(r.error)).sort()).toEqual(["contact", "name"]);
  });

  it("reads the quantity as a whole number and uses 1 when it is left out", () => {
    const r = orderFieldsSchema.safeParse({ ...valid, quantity: " 3 " });
    expect(r.success && r.data.quantity).toBe(3);
    const d = orderFieldsSchema.safeParse(valid);
    expect(d.success && d.data.quantity).toBe(1);
  });

  it("rejects a quantity that is not a whole number of pieces", () => {
    for (const quantity of ["0", "-2", "1.5", "doi", "99999999999"]) {
      const r = orderFieldsSchema.safeParse({ ...valid, quantity });
      expect(r.success, quantity).toBe(false);
      if (!r.success) expect(firstFieldErrors(r.error).quantity).toBeTruthy();
    }
  });
});
