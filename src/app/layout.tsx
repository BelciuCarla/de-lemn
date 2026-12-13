import type { Metadata, Viewport } from "next";
import { Caveat, Cinzel, Cormorant_Garamond, Great_Vibes, Manrope } from "next/font/google";
import "./globals.css";

// Fonts are downloaded at build time and served from our own domain (no Google request at runtime).
// Each one is exposed as a CSS variable used in globals.css and in the engraving preview.
// The three script fonts are only used by the engraving preview, so they are not preloaded.
// Variable fonts: one file covers every weight used (500–700), so a phone downloads two fonts instead of six files.
const serif = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], variable: "--font-serif", display: "swap" });
const sans = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-sans", display: "swap" });
const vibes = Great_Vibes({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--font-vibes", display: "swap", preload: false });
const caveat = Caveat({ subsets: ["latin", "latin-ext"], weight: "600", variable: "--font-caveat", display: "swap", preload: false });
const cinzel = Cinzel({ subsets: ["latin", "latin-ext"], weight: "600", variable: "--font-cinzel", display: "swap", preload: false });

export const metadata: Metadata = {
  // Public address of the site, used for social-media preview images. Set NEXT_PUBLIC_SITE_URL when deploying.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "de.lemn · Creații cu suflet",
  description:
    "Atelier independent de prelucrare a lemnului din Jucu, Cluj. Iesle de Crăciun, mese din stejar masiv, inele, tablouri CNC și piese personalizate, de la schiță la ultimul detaliu.",
  openGraph: {
    title: "de.lemn · Creații cu suflet",
    description: "Obiecte din lemn lucrate manual și CNC, în Jucu, Cluj.",
    images: ["/img/slice.jpg"],
    locale: "ro_RO",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F0E6" },
    { media: "(prefers-color-scheme: dark)", color: "#211C18" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ro" className={[serif.variable, sans.variable, vibes.variable, caveat.variable, cinzel.variable].join(" ")}>
      <body>{children}</body>
    </html>
  );
}
