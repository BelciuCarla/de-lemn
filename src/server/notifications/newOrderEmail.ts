/**
 * The email Markus receives when a new order request arrives.
 * Everything the customer typed is escaped before it goes into the HTML.
 */
import type { SavedOrder } from "@/server/orders/types";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface NewOrderEmail {
  subject: string;
  text: string;
  html: string;
}

export function buildNewOrderEmail(order: SavedOrder, siteUrl?: string): NewOrderEmail {
  const adminUrl = siteUrl ? `${siteUrl.replace(/\/$/, "")}/admin` : null;
  const photos = order.referenceImages.length;
  const rows: [string, string][] = [
    ["Cod", order.code],
    ["Ce dorește", order.productType],
    ["Cantitate", `${order.quantity} buc.`],
    ["Nume", order.name],
    ["Contact", order.contact],
    ["Dimensiuni", order.size || "—"],
    ["Poze de referință", photos ? `${photos}` : "niciuna"],
  ];

  const subject = `Cerere nouă ${order.code}: ${order.productType}`;
  const text = [
    `A sosit o cerere nouă pe site.`,
    ``,
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ``,
    `Detalii:`,
    order.message || "—",
    ``,
    adminUrl ? `Vezi cererea și pozele în panoul atelierului: ${adminUrl}` : `Vezi cererea în panoul atelierului.`,
  ].join("\n");

  const html = `<!doctype html><html lang="ro"><body style="margin:0;background:#F4F0E6;font-family:Arial,Helvetica,sans-serif;color:#211C18">
<div style="max-width:560px;margin:0 auto;padding:28px 22px">
  <p style="margin:0 0 6px;font-size:14px;color:#996D45;font-weight:bold">de.lemn · cerere nouă</p>
  <h1 style="margin:0 0 18px;font-size:24px;font-weight:normal">${escapeHtml(order.productType)}</h1>
  <table role="presentation" style="width:100%;border-collapse:collapse;font-size:15px">
    ${rows.map(([k, v]) => `<tr><td style="padding:7px 0;color:#5b4f44;width:150px;vertical-align:top">${escapeHtml(k)}</td><td style="padding:7px 0;font-weight:bold">${escapeHtml(v)}</td></tr>`).join("")}
  </table>
  <p style="margin:18px 0 6px;color:#5b4f44;font-size:14px">Detalii</p>
  <p style="margin:0;white-space:pre-wrap;font-size:15px;line-height:1.5">${escapeHtml(order.message || "—")}</p>
  ${adminUrl ? `<p style="margin:26px 0 0"><a href="${escapeHtml(adminUrl)}" style="background:#996D45;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;display:inline-block">Deschide panoul atelierului</a></p>` : ""}
</div></body></html>`;

  return { subject, text, html };
}
