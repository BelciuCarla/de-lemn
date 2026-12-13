import { describe, expect, it } from "vitest";
import { buildNewOrderEmail } from "@/server/notifications/newOrderEmail";
import type { SavedOrder } from "@/server/orders/types";

const order: SavedOrder = {
  code: "DL-7K3M9Q",
  name: "Ana <script>alert(1)</script>",
  contact: "ana@exemplu.ro",
  productType: "Iesle din lemn",
  quantity: 1,
  size: "60 cm",
  message: "Pentru Crăciun & cadou",
  referenceImages: ["a.jpg", "b.jpg"],
  status: "nou",
  createdAt: "2026-12-12T10:00:00.000Z",
};

describe("buildNewOrderEmail", () => {
  it("puts the code and the product in the subject", () => {
    expect(buildNewOrderEmail(order).subject).toBe("Cerere nouă DL-7K3M9Q: Iesle din lemn");
  });

  it("escapes what the customer typed", () => {
    const { html } = buildNewOrderEmail(order);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("Pentru Crăciun &amp; cadou");
  });

  it("links to the admin panel when the site address is known", () => {
    expect(buildNewOrderEmail(order, "https://delemn.ro/").text).toContain("https://delemn.ro/admin");
    expect(buildNewOrderEmail(order).html).not.toContain("/admin");
  });

  it("counts the photos without exposing where they are stored", () => {
    const { text, html } = buildNewOrderEmail(order);
    expect(text).toContain("Poze de referință: 2");
    expect(html).not.toContain("a.jpg");
  });
});
