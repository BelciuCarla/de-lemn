import { Fragment } from "react";
import { MARQUEE } from "@/lib/catalog";

/** Endless strip of categories. The list is rendered twice so the CSS loop is seamless. */
export function Marquee() {
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <div className="mq" id="mq" aria-hidden="true">
      <div className="mq-t">
        {items.map((t, i) => (
          <Fragment key={i}>
            <span>{t}</span>
            <i>◦</i>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
