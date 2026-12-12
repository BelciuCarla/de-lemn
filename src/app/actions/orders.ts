"use server";

/**
 * Server Action called by the order form.
 * Everything here runs on the server: secrets (Supabase, Resend) never reach the browser.
 */
import { getOrderServices } from "@/server/orders/services";
import { submitOrder, type SubmitOrderResult } from "@/server/orders/submitOrder";

export async function createOrderAction(formData: FormData): Promise<SubmitOrderResult> {
  return submitOrder(formData, getOrderServices());
}
