/**
 * Handles one order request coming from the form.
 *
 * Steps: validate fields (same Zod schema as the browser) → validate photos (type, size, real
 * file content) → upload photos → save the order → notify the workshop.
 *
 * The order is confirmed to the customer only after it has been saved. A failed email does NOT
 * fail the order: it is saved and visible in the admin panel either way.
 *
 * Services are passed in, so tests can use fakes and the team can swap implementations.
 */
import { checkReferenceFileSet, FILE_MESSAGES, sniffImageType, type ReferenceImageType } from "@/lib/orders/files";
import { firstFieldErrors, orderFieldsSchema, type OrderFieldName } from "@/lib/orders/schema";
import type { OrderStatus } from "@/lib/types";
import { generateOrderCode } from "./code";
import type { OrderServices, ReferenceImage, SavedOrder } from "./types";

/** What the browser gets back. Contains only what the customer typed, never storage paths. */
export interface ConfirmedOrder {
  code: string;
  name: string;
  contact: string;
  productType: string;
  quantity: number;
  size: string;
  message: string;
  status: OrderStatus;
  createdAt: string;
  imageCount: number;
}

export type SubmitOrderResult =
  | { ok: true; order: ConfirmedOrder; notified: boolean }
  | {
      ok: false;
      code: "invalid" | "invalid_files" | "storage_unavailable" | "save_failed" | "rejected";
      message: string;
      fieldErrors?: Partial<Record<OrderFieldName, string>>;
      fileError?: string;
    };

export const SUBMIT_MESSAGES = {
  invalid: "Verifică câmpurile marcate și încearcă din nou.",
  storage: "Nu am putut încărca pozele. Încearcă din nou, sau trimite cererea fără poze și i le arăți lui Markus când te contactează.",
  save: "Cererea nu a putut fi salvată. Încearcă din nou peste câteva momente.",
  rejected: "Cererea nu a putut fi trimisă.",
} as const;

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

export async function submitOrder(formData: FormData, services: OrderServices, log: Pick<Console, "error"> = console): Promise<SubmitOrderResult> {
  // 1. Spam trap: a field hidden from people. Bots fill every field.
  if (text(formData, "website").trim() !== "") return { ok: false, code: "rejected", message: SUBMIT_MESSAGES.rejected };

  // 2. Fields
  const parsed = orderFieldsSchema.safeParse({
    name: text(formData, "name"),
    contact: text(formData, "contact"),
    productType: text(formData, "productType"),
    quantity: formData.has("quantity") ? text(formData, "quantity") : undefined,
    size: text(formData, "size"),
    message: text(formData, "message"),
  });
  if (!parsed.success) {
    return { ok: false, code: "invalid", message: SUBMIT_MESSAGES.invalid, fieldErrors: firstFieldErrors(parsed.error) };
  }

  // 3. Photos: count and size first (cheap), then the real content of each file.
  const files = formData.getAll("images").filter((f): f is File => typeof f === "object" && f !== null && "arrayBuffer" in f && f.size > 0);
  const setError = checkReferenceFileSet(files);
  if (setError) return { ok: false, code: "invalid_files", message: setError, fileError: setError };

  const images: ReferenceImage[] = [];
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const real = sniffImageType(bytes);
    if (!real || real !== (f.type as ReferenceImageType)) {
      return { ok: false, code: "invalid_files", message: FILE_MESSAGES.type, fileError: FILE_MESSAGES.type };
    }
    images.push({ bytes, contentType: real });
  }

  // 4. Upload photos
  const code = generateOrderCode();
  let referenceImages: string[] = [];
  try {
    referenceImages = await Promise.all(images.map((img, i) => services.storage.upload(code, img, i)));
  } catch (err) {
    log.error("[de.lemn] Reference image upload failed", err);
    return { ok: false, code: "storage_unavailable", message: SUBMIT_MESSAGES.storage };
  }

  // 5. Save the order
  let saved: SavedOrder;
  try {
    saved = await services.repository.create({ ...parsed.data, code, referenceImages });
  } catch (err) {
    log.error("[de.lemn] Saving the order failed", err);
    await services.storage.remove?.(referenceImages).catch(() => {}); // don't leave orphan photos behind
    return { ok: false, code: "save_failed", message: SUBMIT_MESSAGES.save };
  }

  // 6. Notify the workshop. A failure here is logged, but the order stays saved.
  let notified = true;
  try {
    await services.notifier.notifyNewOrder(saved);
  } catch (err) {
    notified = false;
    log.error(`[de.lemn] Order ${saved.code} saved, but the notification email failed`, err);
  }

  return {
    ok: true,
    notified,
    order: {
      code: saved.code,
      name: saved.name,
      contact: saved.contact,
      productType: saved.productType,
      quantity: saved.quantity,
      size: saved.size,
      message: saved.message,
      status: saved.status,
      createdAt: saved.createdAt,
      imageCount: saved.referenceImages.length,
    },
  };
}
