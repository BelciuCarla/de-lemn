/**
 * Picks the implementation of each service from the environment variables.
 * This is the ONE place to change when Person 1 / Person 2 deliver the real implementations.
 */
import "server-only";
import { consoleNotifier, readResendConfig, resendNotifier } from "@/server/notifications/notifier";
import { inlineReferenceStorage, readSupabaseStorageConfig, supabaseReferenceStorage } from "@/server/storage/referenceImages";
import { memoryOrderRepository } from "./memoryRepository";
import type { OrderServices } from "./types";

let services: OrderServices | null = null;

export function getOrderServices(): OrderServices {
  if (services) return services;

  const storageCfg = readSupabaseStorageConfig();
  const resendCfg = readResendConfig();

  // TODO(Persoana 1): replace memoryOrderRepository with the Prisma/PostgreSQL repository.
  const repository = memoryOrderRepository;
  const storage = storageCfg ? supabaseReferenceStorage(storageCfg) : inlineReferenceStorage;
  const notifier = resendCfg ? resendNotifier(resendCfg) : consoleNotifier;

  const temporary = [
    "orders are kept in server memory (memoryOrderRepository)",
    !storageCfg && "photos are not uploaded (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set)",
    !resendCfg && "no email is sent (RESEND_API_KEY / ORDER_NOTIFICATION_TO not set)",
  ].filter(Boolean);
  if (temporary.length) console.warn(`[de.lemn] Order flow running with temporary services: ${temporary.join("; ")}.`);

  return (services = { repository, storage, notifier });
}
