import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { listOrders, listProducts } from "@/server/admin/repository";
import { getAdminSession } from "@/server/auth/requireAdmin";

export const metadata: Metadata = {
  title: "Panoul atelierului · de.lemn",
  robots: { index: false, follow: false }, // keep the admin out of search engines
};

export const dynamic = "force-dynamic";

/** /admin — the workshop owner's panel, protected on the server via Auth.js. */
export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  const [products, requests] = await Promise.all([listProducts(), listOrders()]);

  return (
    <AdminPanel
      initialProducts={products}
      initialRequests={requests}
      adminEmail={session.user?.email ?? "markus"}
    />
  );
}
