import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^DL-[A-F0-9]{24}$/.test(id)) return NextResponse.json({ error: "Cererea nu a fost găsită." }, { status: 404 });
  try {
    const order = await getPrisma().order.findUnique({ where: { id }, select: { id: true, date: true, type: true, status: true } });
    if (!order) return NextResponse.json({ error: "Cererea nu a fost găsită." }, { status: 404 });
    return NextResponse.json({ order: { ...order, status: order.status === "in_lucru" ? "în lucru" : order.status } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Nu am putut verifica cererea." }, { status: 500 });
  }
}
