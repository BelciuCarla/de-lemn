import { LogoMark } from "./Logo";

const LINKS = [
  { href: "#craciun", label: "Crăciun" },
  { href: "#poveste", label: "Atelierul" },
  { href: "#catalog", label: "Catalog" },
  { href: "#gravura", label: "Gravură" },
  { href: "#galerie", label: "Galerie" },
  { href: "#urmarire", label: "Urmărire" },
];

export function Header() {
  return (
    <header>
      <nav className="nav" aria-label="Principal">
        <a className="logo" href="#atelier" aria-label="de.lemn, începutul paginii">
          <LogoMark />
          de.lemn
        </a>
        <div className="links">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
        <a className="cta" href="#comanda">
          Comandă unicat
        </a>
      </nav>
    </header>
  );
}
