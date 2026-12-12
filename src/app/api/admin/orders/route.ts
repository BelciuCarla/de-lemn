import { NextResponse } from "next/server";
import { listOrders } from "@/server/admin/repository";
import { requireAdmin } from "@/server/auth/requireAdmin";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.ok) return authResult.response;

  const orders = await listOrders();
  return NextResponse.json({ orders });
}
