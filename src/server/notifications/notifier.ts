/**
 * Notifies the workshop about new orders.
 * - resendNotifier: sends an email with Resend (https://resend.com).
 * - consoleNotifier: TEMPORARY fallback when Resend is not configured; only writes to the server log.
 */
import { Resend } from "resend";
import type { OrderNotifier, SavedOrder } from "@/server/orders/types";
import { buildNewOrderEmail } from "./newOrderEmail";

export interface ResendConfig {
  apiKey: string;
  to: string[];
  from: string;
  siteUrl?: string;
}

export function readResendConfig(env: NodeJS.ProcessEnv = process.env): ResendConfig | null {
  const apiKey = env.RESEND_API_KEY;
  const to = (env.ORDER_NOTIFICATION_TO || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!apiKey || !to.length) return null;
  return {
    apiKey,
    to,
    // "onboarding@resend.dev" works without a verified domain, but only sends to the Resend account's own email.
    from: env.ORDER_NOTIFICATION_FROM || "de.lemn <onboarding@resend.dev>",
    siteUrl: env.NEXT_PUBLIC_SITE_URL,
  };
}

export function resendNotifier(cfg: ResendConfig): OrderNotifier {
  const resend = new Resend(cfg.apiKey);
  return {
    async notifyNewOrder(order: SavedOrder) {
      const email = buildNewOrderEmail(order, cfg.siteUrl);
      const { error } = await resend.emails.send({
        from: cfg.from,
        to: cfg.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
        // Markus can answer straight from his inbox when the customer left an email address.
        ...(order.contact.includes("@") ? { replyTo: order.contact } : {}),
      });
      if (error) throw new Error(`Resend: ${error.message}`);
    },
  };
}

export const consoleNotifier: OrderNotifier = {
  async notifyNewOrder(order: SavedOrder) {
    console.info(`[de.lemn] New order ${order.code} (${order.productType}). Email not sent: RESEND_API_KEY / ORDER_NOTIFICATION_TO are not set.`);
  },
};
