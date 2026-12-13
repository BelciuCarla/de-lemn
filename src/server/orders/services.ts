/**
 * Picks the implementation of each service from the environment variables.
 * This is the ONE place to change when Person 1 / Person 2 deliver the real implementations.
 */
import "server-only";
import { consoleNotifier, readResendConfig, resendNotifier } from "@/server/notifications/notifier";
import { inlineReferenceStorage, readSupabaseStorageConfig, supabaseReferenceStorage } from "@/server/storage/referenceImages";
import { getPrisma } from "@/lib/prisma";
import { memoryOrderRepository } from "./memoryRepository";
import { prismaOrderRepository } from "./prismaRepository";
import type { OrderServices } from "./types";

let services: OrderServices | null = null;

export function getOrderServices(): OrderServices {
  if (services) return services;

  const storageCfg = readSupabaseStorageConfig();
  const resendCfg = readResendConfig();

  // Orders go to the team's PostgreSQL database (Prisma, src/lib/prisma.ts) as soon as DATABASE_URL is
  // set: the same table the admin panel and order tracking read. Without it (local work), server memory.
  const repository = process.env.DATABASE_URL
    ? prismaOrderRepository({ order: { create: (args) => getPrisma().order.create(args) } })
    : memoryOrderRepository;
  const storage = storageCfg ? supabaseReferenceStorage(storageCfg) : inlineReferenceStorage;
  const notifier = resendCfg ? resendNotifier(resendCfg) : consoleNotifier;

  const temporary = [
    repository === memoryOrderRepository && "orders are kept in server memory (DATABASE_URL not set)",
    !storageCfg && "photos are not uploaded (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set)",
    !resendCfg && "no email is sent (RESEND_API_KEY / ORDER_NOTIFICATION_TO not set)",
  ].filter(Boolean);
  if (temporary.length) console.warn(`[de.lemn] Order flow running with temporary services: ${temporary.join("; ")}.`);

  return (services = { repository, storage, notifier });
}
