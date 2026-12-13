/**
 * Order request: validation shared by the browser (React Hook Form) and the server (Server Action).
 * Import from both sides — this file must stay free of server-only code.
 */
import { z } from "zod";
import { isValidContact } from "@/lib/validation";

export const ORDER_LIMITS = {
  name: 80,
  contact: 120,
  productType: 120,
  size: 80,
  message: 2000,
  /** Largest quantity the database column (PostgreSQL int) holds. */
  quantity: 2147483647,
} as const;

export const orderFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Scrie-ne numele tău.")
    .max(ORDER_LIMITS.name, `Numele poate avea cel mult ${ORDER_LIMITS.name} de caractere.`),
  contact: z
    .string()
    .trim()
    .min(1, "Lasă un email sau un număr de telefon, ca Markus să te poată contacta.")
    .max(ORDER_LIMITS.contact, `Contactul poate avea cel mult ${ORDER_LIMITS.contact} de caractere.`)
    .refine(isValidContact, "Scrie un email valid sau un număr de telefon cu cel puțin 9 cifre."),
  productType: z
    .string()
    .trim()
    .min(1, "Alege ce vrei să facem.")
    .max(ORDER_LIMITS.productType, "Alegerea nu este validă."),
  /** Typed as text in the form; a whole number of pieces (1 when left out). */
  quantity: z
    .string()
    .trim()
    .default("1")
    .refine((v) => /^\d{1,10}$/.test(v), "Scrie câte bucăți vrei, de exemplu 1.")
    .transform(Number)
    .refine((n) => n >= 1 && n <= ORDER_LIMITS.quantity, "Alege o cantitate validă, de cel puțin o bucată."),
  size: z.string().trim().max(ORDER_LIMITS.size, `Dimensiunile pot avea cel mult ${ORDER_LIMITS.size} de caractere.`),
  message: z.string().trim().max(ORDER_LIMITS.message, `Detaliile pot avea cel mult ${ORDER_LIMITS.message} de caractere.`),
});

/** Values as typed in the form (before trimming). */
export type OrderFieldsInput = z.input<typeof orderFieldsSchema>;
/** Values after validation (trimmed). */
export type OrderFields = z.output<typeof orderFieldsSchema>;
export type OrderFieldName = keyof OrderFields;

export const EMPTY_ORDER_FIELDS: OrderFieldsInput = { name: "", contact: "", productType: "", quantity: "1", size: "", message: "" };

/** Turns a Zod error into { field: "first message" }, the shape the form shows under each input. */
export function firstFieldErrors(error: z.ZodError): Partial<Record<OrderFieldName, string>> {
  const flat = z.flattenError(error).fieldErrors as Partial<Record<OrderFieldName, string[]>>;
  const out: Partial<Record<OrderFieldName, string>> = {};
  for (const [k, msgs] of Object.entries(flat) as [OrderFieldName, string[] | undefined][]) {
    if (msgs?.[0]) out[k] = msgs[0];
  }
  return out;
}
