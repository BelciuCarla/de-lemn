import { NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/catalog";
import type { Category } from "@/lib/types";
import { listProducts, saveProduct } from "@/server/admin/repository";
import { requireAdmin } from "@/server/auth/requireAdmin";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const products = await listProducts();
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const authResult = await requireAdmin(request);
  if (!authResult.ok) return authResult.response;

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
      name,
      cat: cat as Category,
      img,
      modelUrl,
      priceLabel,
      desc,
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Nu am putut salva produsul." }, { status: 500 });
  }
}
