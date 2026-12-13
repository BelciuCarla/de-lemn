import { LogoMark } from "./Logo";

const LINKS = [
  { href: "#craciun", label: "Crăciun" },
  { href: "#poveste", label: "Atelierul" },
  { href: "#catalog", label: "Catalog" },
  { href: "#gravura", label: "Gravură" },
  { href: "#galerie", label: "Galerie" },
  { href: "#urmarire", label: "Urmărire" },
];

/** `base` is "" on the home page and "/" on other pages, so the section links lead back home. */
export function Header({ base = "" }: { base?: string }) {
  return (
    <header>
      <nav className="nav" aria-label="Principal">
        <a className="logo" href={`${base}#atelier`} aria-label="de.lemn, pagina principală">
          <LogoMark />
          de.lemn
        </a>
        <div className="links">
          {LINKS.map((l) => (
            <a key={l.href} href={base + l.href}>
              {l.label}
            </a>
          ))}
        </div>
        <a className="cta" href={`${base}#comanda`}>
          Comandă unicat
        </a>
      </nav>
    </header>
  );
}
