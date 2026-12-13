import { NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/catalog";
import type { Category } from "@/lib/types";
import { deleteProduct, saveProduct } from "@/server/admin/repository";
import { requireAdmin } from "@/server/auth/requireAdmin";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  const authResult = await requireAdmin(request);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "ID produs invalid." }, { status: 400 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const cat = typeof body.cat === "string" ? body.cat : "";
    const img = typeof body.img === "string" ? body.img.trim() : "";
    const desc = typeof body.desc === "string" ? body.desc.trim() : "";
    const modelUrl = typeof body.modelUrl === "string" && body.modelUrl.trim() ? body.modelUrl.trim() : null;
    if (body.priceLabel !== undefined && body.priceLabel !== null &&
        (typeof body.priceLabel !== "string" || body.priceLabel.length > 200)) {
      return NextResponse.json({ error: "Prețul trebuie să fie un text de maximum 200 de caractere." }, { status: 400 });
    }
    const priceLabel = body.priceLabel === undefined ? undefined :
      typeof body.priceLabel === "string" ? body.priceLabel.trim() || null : null;

    if (!name) {
      return NextResponse.json({ error: "Numele produsului este obligatoriu." }, { status: 400 });
    }
    if (!CATEGORIES.includes(cat as Category)) {
      return NextResponse.json({ error: "Categoria selectată nu este validă." }, { status: 400 });
    }
    if (!img) {
      return NextResponse.json({ error: "Imaginea produsului este obligatorie." }, { status: 400 });
    }

    const product = await saveProduct({
      id: numericId,
      name,
      cat: cat as Category,
      img,
      modelUrl,
      priceLabel,
      desc,
    });
    return NextResponse.json({ product });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Nu am putut actualiza produsul.";
    const status = message.includes("nu a fost găsit") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const authResult = await requireAdmin(request);
  if (!authResult.ok) return authResult.response;

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "ID produs invalid." }, { status: 400 });
  }

  const deleted = await deleteProduct(numericId);
  if (!deleted) {
    return NextResponse.json({ error: "Produsul nu a fost găsit." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
