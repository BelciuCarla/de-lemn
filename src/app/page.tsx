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
export default function HomePage() {
  return (
    <SiteProvider>
      <Header />
      <main className="site">
        <Hero />
        <Marquee />
        <Christmas />
        <Catalog />
        <Engraving />
        <Gallery />
        <OrderForm />
        <Tracking />
        <Story />
        <InstagramBand />
      </main>
      <Footer />
      <SiteMotion />
    </SiteProvider>
  );
}
