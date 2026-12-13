import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { isValidContact, isValidQuantity } from "@/lib/validation";
import { isSameOriginRequest } from "@/lib/request-origin";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: "Origine invalidă." }, { status: 403 });
  try {
    const raw = await request.text();
    if (raw.length > 2_000_000) return NextResponse.json({ error: "Cererea este prea mare." }, { status: 413 });
    const body = JSON.parse(raw) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const contact = typeof body.contact === "string" ? body.contact.trim() : "";
    const type = typeof body.type === "string" ? body.type.trim() : "";
    const size = typeof body.size === "string" ? body.size.trim() : "";
    const msg = typeof body.msg === "string" ? body.msg.trim() : "";
    const quantity = body.quantity === undefined ? 1 : body.quantity;
    const imgs = body.imgs;
    if (!isValidQuantity(quantity) || !name || name.length > 200 || !isValidContact(contact) || contact.length > 200 || !type || type.length > 200 || size.length > 200 || msg.length > 5000 ||
        !Array.isArray(imgs) || imgs.length > 6 || !imgs.every((img) => typeof img === "string" && /^data:image\/(jpeg|png|webp);base64,/i.test(img))) {
      return NextResponse.json({ error: "Datele comenzii nu sunt valide." }, { status: 400 });
    }
    const id = `DL-${randomBytes(12).toString("hex").toUpperCase()}`;
    const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Bucharest", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const order = await getPrisma().order.create({ data: { id, date, name, contact, type, quantity, size, msg, imgs } });
    return NextResponse.json({ order: { id: order.id, date: order.date, type: order.type, status: "nou" } }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Cerere invalidă." }, { status: 400 });
    return NextResponse.json({ error: "Nu am putut salva cererea." }, { status: 500 });
  }
}
