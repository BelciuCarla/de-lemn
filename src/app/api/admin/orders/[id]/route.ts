import { NextResponse } from "next/server";
import { STATUSES } from "@/lib/catalog";
import type { OrderStatus } from "@/lib/types";
import { deleteOrder, updateOrderStatus } from "@/server/admin/repository";
import { requireAdmin } from "@/server/auth/requireAdmin";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireAdmin(request);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Cod comandă invalid." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const status = typeof body.status === "string" ? body.status : "";
    if (!STATUSES.includes(status as OrderStatus)) {
      return NextResponse.json({ error: "Stadiu invalid." }, { status: 400 });
    }

    const updated = await updateOrderStatus(id, status as OrderStatus);
    if (!updated) {
      return NextResponse.json({ error: "Cererea nu a fost găsită." }, { status: 404 });
    }
    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: "Nu am putut actualiza stadiul." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authResult = await requireAdmin(request);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Cod comandă invalid." }, { status: 400 });
  }

  const deleted = await deleteOrder(id);
  if (!deleted) {
    return NextResponse.json({ error: "Cererea nu a fost găsită." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
