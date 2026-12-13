import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { ProductView } from "@/components/product/ProductView";
import { imageSrc, seedState } from "@/lib/catalog";
import { drawingSize } from "@/lib/drawing/layout";
import { drawingFor } from "@/lib/drawings";
import { PRODUCT_DETAILS, findBySlug, pieceKey, productSlug } from "@/lib/products";

type Params = { params: Promise<{ slug: string }> };

const catalog = () => seedState().products;

/** Every catalog product gets its page built ahead of time. */
export function generateStaticParams() {
  const products = catalog();
  return products.map((p) => ({ slug: productSlug(p, products) }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const p = findBySlug(catalog(), slug);
  // products added from the workshop panel live in the browser's demo catalog: no server preview
  if (!p) return { title: "Produs · de.lemn", robots: { index: false } };
  return {
    title: `${p.name} · de.lemn`,
    description: `${p.desc} Lucrat manual și CNC în atelierul de.lemn din Jucu, Cluj. Vezi fotografii, modelul 3D și planul cu dimensiuni.`,
    openGraph: { title: `${p.name} · de.lemn`, description: p.desc, images: [imageSrc(p.img)], locale: "ro_RO", type: "website" },
    alternates: { canonical: `/produs/${slug}` },
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const p = findBySlug(catalog(), slug);
  const piece = p ? pieceKey(p) : undefined;
  const details = piece ? PRODUCT_DETAILS[piece] : undefined;
  const spec = piece ? drawingFor(piece) : undefined;
  const size = spec ? drawingSize(spec) : undefined;

  // structured data for search engines; no price: every piece is priced on request
  const jsonLd = p && {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.desc,
    image: imageSrc(p.img),
    category: p.cat,
    brand: { "@type": "Brand", name: "de.lemn" },
    ...(details && { material: details.material }),
    ...(size && {
      width: { "@type": "QuantitativeValue", value: size.l, unitCode: "MMT" },
      depth: { "@type": "QuantitativeValue", value: size.d, unitCode: "MMT" },
      height: { "@type": "QuantitativeValue", value: size.h, unitCode: "MMT" },
    }),
  };

  return (
    <>
      <Header base="/" />
      <main className="site">
        <ProductView seed={p} slug={slug} />
      </main>
      <Footer base="/" />
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
    </>
  );
}
