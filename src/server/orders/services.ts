/**
 * Picks the implementation of each service from the environment variables.
 * This is the ONE place to change when Person 1 / Person 2 deliver the real implementations.
 */
import "server-only";
import { consoleNotifier, readResendConfig, resendNotifier } from "@/server/notifications/notifier";
import { inlineReferenceStorage, readSupabaseStorageConfig, supabaseReferenceStorage } from "@/server/storage/referenceImages";
import { httpOrderRepository, readOrdersApiConfig } from "./httpRepository";
import { memoryOrderRepository } from "./memoryRepository";
import type { OrderServices } from "./types";

let services: OrderServices | null = null;

export function getOrderServices(): OrderServices {
  if (services) return services;

  const storageCfg = readSupabaseStorageConfig();
  const resendCfg = readResendConfig();
  const apiCfg = readOrdersApiConfig();

  // Person 1's Go API when ORDERS_API_URL + ORDERS_API_INTERNAL_KEY are set; server memory otherwise.
  const repository = apiCfg ? httpOrderRepository(apiCfg) : memoryOrderRepository;
  const storage = storageCfg ? supabaseReferenceStorage(storageCfg) : inlineReferenceStorage;
  const notifier = resendCfg ? resendNotifier(resendCfg) : consoleNotifier;

  const temporary = [
    !apiCfg && "orders are kept in server memory (ORDERS_API_URL / ORDERS_API_INTERNAL_KEY not set)",
    !storageCfg && "photos are not uploaded (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not set)",
    !resendCfg && "no email is sent (RESEND_API_KEY / ORDER_NOTIFICATION_TO not set)",
  ].filter(Boolean);
  if (temporary.length) console.warn(`[de.lemn] Order flow running with temporary services: ${temporary.join("; ")}.`);

  return (services = { repository, storage, notifier });
}
