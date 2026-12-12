import { getPrisma } from "@/lib/prisma";
import { CATEGORIES } from "@/lib/catalog";
import type { Category } from "@/lib/types";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SiteMotion } from "@/components/motion/SiteMotion";
import { SiteProvider } from "@/components/providers/SiteProvider";
import { Catalog } from "@/components/sections/Catalog";
import { Christmas } from "@/components/sections/Christmas";
import { Engraving } from "@/components/sections/Engraving";
import { Gallery } from "@/components/sections/Gallery";
import { Hero } from "@/components/sections/Hero";
import { InstagramBand } from "@/components/sections/InstagramBand";
import { Marquee } from "@/components/sections/Marquee";
import { OrderForm } from "@/components/sections/OrderForm";
import { Story } from "@/components/sections/Story";
import { Tracking } from "@/components/sections/Tracking";

/** Home page: one long page of sections, linked from the header by #anchors. */
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const records = await getPrisma().product.findMany({ orderBy: { id: "asc" } });
  const products = records.filter((p) => CATEGORIES.includes(p.category as Category)).map((p) => ({ id: p.id, name: p.name, cat: p.category as Category, img: p.image, modelUrl: p.modelUrl, desc: p.description, priceLabel: p.priceLabel }));
  return (
    <SiteProvider>
      <Header />
      <main className="site">
        <Hero />
        <Marquee />
        <Christmas />
        <Story />
        <Catalog products={products} />
        <Engraving />
        <Gallery />
        <OrderForm products={products} />
        <Tracking />
        <InstagramBand />
      </main>
      <Footer />
      <SiteMotion />
    </SiteProvider>
  );
}
