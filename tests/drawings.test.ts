import { describe, expect, it } from "vitest";
import { seedState } from "@/lib/catalog";
import { DRAWINGS } from "@/lib/drawings";
import { SHEET, layoutSheet, overlap, textBox, type Rect, type TextItem } from "@/lib/drawing/layout";
import { findBySlug, productSlug, slugify } from "@/lib/products";

const info = { name: "Test", material: "Stejar masiv", finish: "Ulei", date: "13.12.2026" };
const inside = (r: Rect) => r.x >= SHEET.border - 0.01 && r.y >= SHEET.border - 0.01 && r.x + r.w <= SHEET.w - SHEET.border + 0.01 && r.y + r.h <= SHEET.h - SHEET.border + 0.01;

describe("slugs", () => {
  it("drops diacritics and punctuation", () => {
    expect(slugify("Masă din stejar masiv")).toBe("masa-din-stejar-masiv");
    expect(slugify("Căluț balansoar")).toBe("calut-balansoar");
    expect(slugify("  Turn de învățare, pentru copii!  ")).toBe("turn-de-invatare-pentru-copii");
  });

  it("gives every catalog product its own address, and finds it again", () => {
    const products = seedState().products;
    const slugs = products.map((p) => productSlug(p, products));
    expect(new Set(slugs).size).toBe(products.length);
    for (const p of products) expect(findBySlug(products, productSlug(p, products))?.id).toBe(p.id);
  });

  it("keeps two products with the same name apart", () => {
    const list = [{ id: 1, name: "Cutie" }, { id: 7, name: "Cutie" }];
    expect(productSlug(list[0], list)).toBe("cutie");
    expect(productSlug(list[1], list)).toBe("cutie-7");
  });

  it("has a drawing for every catalog product", () => {
    for (const p of seedState().products) expect(DRAWINGS[p.img as keyof typeof DRAWINGS], p.name).toBeDefined();
  });
});

describe.each(Object.entries(DRAWINGS))("drawing of %s", (key, spec) => {
  const sheet = layoutSheet(spec!, { ...info, name: key });

  it("fits on the sheet, every view and the title block inside the border", () => {
    for (const v of sheet.views) expect(inside(v.frame), `${v.name} ${JSON.stringify(v.frame)}`).toBe(true);
    expect(inside(sheet.title.rect)).toBe(true);
  });

  it("keeps the views apart and away from the title block", () => {
    for (const a of sheet.views) {
      expect(overlap(a.frame, sheet.title.rect), `${a.name} hits the title block`).toBe(false);
      for (const b of sheet.views) if (a !== b) expect(overlap(a.rect, b.rect), `${a.name} / ${b.name}`).toBe(false);
    }
  });

  it("has no text on top of other text, and all text on the sheet", () => {
    const texts: TextItem[] = sheet.views.flatMap((v) => [v.label, ...v.dims.map((d) => d.text), ...v.notes.map((n) => n.text)]).filter((t) => t.text);
    const boxes = texts.map(textBox);
    boxes.forEach((b, i) => {
      expect(inside(b), `"${texts[i].text}" leaves the sheet`).toBe(true);
      expect(overlap(b, sheet.title.rect), `"${texts[i].text}" is on the title block`).toBe(false);
      for (let j = i + 1; j < boxes.length; j++) expect(overlap(b, boxes[j]), `"${texts[i].text}" / "${texts[j].text}"`).toBe(false);
    });
  });

  it("shows the overall size", () => {
    const front = sheet.views.find((v) => v.name === "front")!;
    const values = front.dims.map((d) => Math.round(d.text.mm ?? 0));
    expect(values).toContain(sheet.size.l);
    expect(values).toContain(sheet.size.h);
  });
});
