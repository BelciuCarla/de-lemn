import { describe, expect, it, vi } from "vitest";
import { FILE_MESSAGES } from "@/lib/orders/files";
import { ORDER_CODE_PATTERN } from "@/server/orders/code";
import { submitOrder, SUBMIT_MESSAGES } from "@/server/orders/submitOrder";
import type { NewOrder, OrderServices, SavedOrder } from "@/server/orders/types";

const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const jpeg = (name = "poza.jpg") => new File([JPEG_BYTES], name, { type: "image/jpeg" });

function formData(fields: Record<string, string> = {}, files: File[] = []) {
  const fd = new FormData();
  const base = { name: "Ana", contact: "ana@exemplu.ro", productType: "Iesle din lemn", size: "60 cm", message: "Pentru Crăciun", website: "", ...fields };
  Object.entries(base).forEach(([k, v]) => fd.append(k, v));
  files.forEach((f) => fd.append("images", f));
  return fd;
}

function fakeServices(overrides: Partial<{ upload: OrderServices["storage"]["upload"]; create: OrderServices["repository"]["create"]; notify: OrderServices["notifier"]["notifyNewOrder"] }> = {}) {
  const saved: NewOrder[] = [];
  const services: OrderServices = {
    storage: {
      upload: overrides.upload ?? vi.fn(async (code: string, _img, i: number) => `test/${code}/${i}.jpg`),
      remove: vi.fn(async () => {}),
    },
    repository: {
      create:
        overrides.create ??
        vi.fn(async (o: NewOrder): Promise<SavedOrder> => {
          saved.push(o);
          return { ...o, status: "nou", createdAt: "2026-12-12T10:00:00.000Z" };
        }),
    },
    notifier: { notifyNewOrder: overrides.notify ?? vi.fn(async () => {}) },
  };
  return { services, saved };
}

const silent = { error: vi.fn() };

describe("submitOrder", () => {
  it("validates, uploads the photos, saves the order and notifies the workshop", async () => {
    const { services, saved } = fakeServices();
    const res = await submitOrder(formData({}, [jpeg(), jpeg("b.jpg")]), services, silent);

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.order.code).toMatch(ORDER_CODE_PATTERN);
    expect(res.order.imageCount).toBe(2);
    expect(res.notified).toBe(true);
    expect(saved).toHaveLength(1);
    expect(saved[0].referenceImages).toEqual([`test/${res.order.code}/0.jpg`, `test/${res.order.code}/1.jpg`]);
    expect(saved[0].message).toBe("Pentru Crăciun");
    expect(services.notifier.notifyNewOrder).toHaveBeenCalledOnce();
    // The browser never sees where the photos are stored.
    expect(JSON.stringify(res)).not.toContain("test/");
  });

  it("works without photos", async () => {
    const { services } = fakeServices();
    const res = await submitOrder(formData(), services, silent);
    expect(res.ok && res.order.imageCount).toBe(0);
    expect(services.storage.upload).not.toHaveBeenCalled();
  });

  it("returns field errors with the same messages as the browser, and saves nothing", async () => {
    const { services, saved } = fakeServices();
    const res = await submitOrder(formData({ name: "", contact: "abc" }), services, silent);
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("invalid");
    expect(res.fieldErrors?.name).toBe("Scrie-ne numele tău.");
    expect(res.fieldErrors?.contact).toMatch(/email valid/);
    expect(saved).toHaveLength(0);
  });

  it("rejects a file that only pretends to be an image", async () => {
    const { services, saved } = fakeServices();
    const fake = new File([new Uint8Array([0x4d, 0x5a, 0x90, 0])], "virus.jpg", { type: "image/jpeg" });
    const res = await submitOrder(formData({}, [fake]), services, silent);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fileError).toBe(FILE_MESSAGES.type);
    expect(saved).toHaveLength(0);
  });

  it("rejects too many photos", async () => {
    const { services } = fakeServices();
    const res = await submitOrder(formData({}, Array.from({ length: 7 }, () => jpeg())), services, silent);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.fileError).toBe(FILE_MESSAGES.tooMany);
  });

  it("does not save the order when the photo storage is down", async () => {
    const { services, saved } = fakeServices({ upload: vi.fn(async () => Promise.reject(new Error("storage down"))) });
    const res = await submitOrder(formData({}, [jpeg()]), services, silent);
    expect(res).toMatchObject({ ok: false, code: "storage_unavailable", message: SUBMIT_MESSAGES.storage });
    expect(saved).toHaveLength(0);
  });

  it("reports a save failure and removes the photos it had uploaded", async () => {
    const { services } = fakeServices({ create: vi.fn(async () => Promise.reject(new Error("db down"))) });
    const res = await submitOrder(formData({}, [jpeg()]), services, silent);
    expect(res).toMatchObject({ ok: false, code: "save_failed", message: SUBMIT_MESSAGES.save });
    expect(services.notifier.notifyNewOrder).not.toHaveBeenCalled();
    expect(services.storage.remove).toHaveBeenCalledOnce();
  });

  it("keeps the order when the email fails", async () => {
    const log = { error: vi.fn() };
    const { services, saved } = fakeServices({ notify: vi.fn(async () => Promise.reject(new Error("resend down"))) });
    const res = await submitOrder(formData(), services, log);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.notified).toBe(false);
    expect(saved).toHaveLength(1);
    expect(log.error).toHaveBeenCalled();
  });

  it("ignores bots that fill in the hidden field", async () => {
    const { services, saved } = fakeServices();
    const res = await submitOrder(formData({ website: "https://spam.example" }), services, silent);
    expect(res).toMatchObject({ ok: false, code: "rejected" });
    expect(saved).toHaveLength(0);
  });
});
