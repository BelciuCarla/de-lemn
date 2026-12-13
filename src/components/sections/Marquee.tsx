import Link from "next/link";
import { Fragment } from "react";
import { MARQUEE, seedState } from "@/lib/catalog";
import { productHref } from "@/lib/products";

/**
 * Endless strip of products. Every item opens its product page (photos, 3D and the 2D plan).
 * The list is rendered twice so the CSS loop is seamless; the second copy is hidden from screen
 * readers and from the keyboard. The strip stops while the pointer or focus is on it.
 */
export function Marquee() {
  const products = seedState().products;
  const href = (item: (typeof MARQUEE)[number]) => {
    const p = item.img && products.find((x) => x.img === item.img);
    return p ? productHref(p, products) : (item.href ?? "#catalog");
  };
  return (
    <nav className="mq" id="mq" aria-label="Produse">
      <div className="mq-t">
        {[0, 1].map((copy) => (
          <Fragment key={copy}>
            {MARQUEE.map((item) => (
              <Fragment key={item.label}>
                <Link href={href(item)} aria-hidden={copy ? true : undefined} tabIndex={copy ? -1 : undefined}>
                  {item.label}
                </Link>
                <i aria-hidden="true">◦</i>
              </Fragment>
            ))}
          </Fragment>
        ))}
      </div>
    </nav>
  );
}
