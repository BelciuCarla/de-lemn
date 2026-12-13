import { NextResponse } from "next/server";
import { listProducts } from "@/server/admin/repository";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return NextResponse.json({ products: await listProducts() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Catalogul nu este disponibil." }, { status: 500 });
  }
}
