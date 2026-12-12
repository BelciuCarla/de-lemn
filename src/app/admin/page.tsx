import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";

export const metadata: Metadata = {
  title: "Panoul atelierului · de.lemn",
  robots: { index: false, follow: false }, // keep the admin out of search engines
};

/** /admin — the workshop owner's panel. In the prototype it has no login (see README). */
export default function AdminPage() {
  return <AdminPanel />;
}
