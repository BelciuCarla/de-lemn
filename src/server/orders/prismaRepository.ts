/**
 * OrderRepository backed by PostgreSQL through Prisma (Person 1).
 *
 * This file does NOT import Prisma itself: it receives Person 1's Prisma client as a parameter.
 * So it builds and is tested before the schema exists, and Person 1 keeps full ownership of
 * prisma/schema.prisma and of the client. To switch it on, in ./services.ts:
 *
 *   import { prisma } from "@/server/db";            // wherever Person 1 exports the client
 *   const repository = prismaOrderRepository(prisma);
 *
 * The column names follow OrderRequest in src/lib/types.ts, so the admin panel and order tracking
 * read the same names the site already uses. Expected model (see docs/persoana-3-comenzi.md):
 *
 *   model Order {
 *     id        String   @id            // public random code, e.g. "DL-7K3M9Q"
 *     date      String                  // "YYYY-MM-DD", Romanian time
 *     name      String
 *     contact   String
 *     type      String
 *     quantity  Int      @default(1)
 *     size      String   @default("")
 *     msg       String   @default("")
 *     imgs      String[]                // paths in the private Supabase bucket, never public URLs
 *     status    String   @default("nou")
 *     createdAt DateTime @default(now())
 *   }
 */
import type { OrderStatus } from "@/lib/types";
import type { NewOrder, OrderRepository, SavedOrder } from "./types";

/** What this repository writes. Status and createdAt come from the database defaults. */
export interface OrderCreateData {
  id: string;
  date: string;
  name: string;
  contact: string;
  type: string;
  quantity: number;
  size: string;
  msg: string;
  imgs: string[];
}

/** The only part of the Prisma client this file needs. Person 1's `prisma` object fits it. */
export interface PrismaOrderClient {
  order: {
    create(args: { data: OrderCreateData }): Promise<{ id: string; status?: unknown; createdAt?: Date | string | null }>;
  };
}

/** Today's date in Romania as YYYY-MM-DD (the server itself may run in UTC). */
export function romanianDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** The site's status values; plain-ASCII spellings are accepted in case the schema uses an enum. */
const STATUS: Record<string, OrderStatus> = {
  nou: "nou",
  discutat: "discutat",
  "în lucru": "în lucru",
  "in lucru": "în lucru",
  in_lucru: "în lucru",
  gata: "gata",
};

export function toOrderStatus(value: unknown): OrderStatus {
  return (typeof value === "string" && STATUS[value.trim().toLowerCase()]) || "nou";
}

export function prismaOrderRepository(db: PrismaOrderClient, now: () => Date = () => new Date()): OrderRepository {
  return {
    async create(order: NewOrder): Promise<SavedOrder> {
      const at = now();
      // Throws if the row cannot be saved (database down, duplicate code…): submitOrder then
      // removes the uploaded photos and tells the customer, without showing a confirmation.
      const row = await db.order.create({
        data: {
          id: order.code,
          date: romanianDate(at),
          name: order.name,
          contact: order.contact,
          type: order.productType,
          quantity: order.quantity,
          size: order.size,
          msg: order.message,
          imgs: order.referenceImages,
        },
      });
      const createdAt = row.createdAt ? new Date(row.createdAt).toISOString() : at.toISOString();
      return { ...order, code: row.id, status: toOrderStatus(row.status), createdAt };
    },
  };
}
