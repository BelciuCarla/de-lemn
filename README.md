# de.lemn

Website for **de.lemn**, an independent woodworking workshop in Jucu, Cluj (Romania).
Built with **Next.js (App Router) + React + TypeScript**.

The site text is in Romanian; the code and this README are in English.

## Quick start

Requirements: [Node.js](https://nodejs.org) 20.9 or newer.

```bash
npm install        # install dependencies (creates node_modules/, never committed)
npm run dev        # development server with hot reload → http://localhost:3000
```

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Production build (also type-checks the code) |
| `npm start` | Serves the production build |
| `npm run lint` | ESLint, with the official Next.js + React rules |
| `npm run typecheck` | TypeScript check without building |
| `npm test` | Unit tests with Vitest |

## What's in the site

- **Home page `/`**, one long page whose sections are linked from the header by `#anchors`:
  - hero with a rotating wood slice
  - Christmas nativity
  - the workshop's story and process
  - sketch → finished piece slider, and a 3D view of the same piece
  - catalog with a 3D view per product
  - engraving preview on the product photo
  - gallery
  - custom-order form
  - order tracking
- **Admin `/admin`**, the owner's panel: change order status, add / edit / delete products (with undo), reset the demo data.
- **3D models**: drag to rotate in any direction, pinch or scroll to zoom, two fingers to pan.
- **Responsive**: phone (≤600px: 2-column catalog, square sketch slider, single-column forms), tablet portrait (601–860px: 3-column catalog) and tablet landscape (861–1024px), desktop above. Touch targets are at least ~42px. Inline 3D viewers let a vertical swipe scroll the page; the 3D dialog rotates freely.
- **Animations**: GSAP + ScrollTrigger, including subtle wooden beams in the background. All motion is off when the visitor's system asks for reduced motion.

## Project structure

```
src/
├── app/                      ← ROUTES. Every folder with a page.tsx is a URL.
│   ├── layout.tsx            Root layout: <html>, fonts (next/font), SEO metadata
│   ├── page.tsx              "/"      — composes the home-page sections
│   ├── admin/page.tsx        "/admin" — the workshop owner's panel
│   ├── globals.css           All styles (design tokens + components)
│   └── icon.svg              Favicon (Next.js picks it up automatically)
├── components/
│   ├── layout/               Header, Footer, Logo
│   ├── sections/             One file per home-page section (Hero, Catalog, Engraving, OrderForm…)
│   ├── admin/                AdminPanel, RequestsList, ProductsManager
│   ├── ui/                   Reusable pieces: Viewer3D, Model3DDialog, Beams, SplitWords, Toast
│   ├── providers/            SiteProvider: shared actions between sections (React Context)
│   └── motion/               SiteMotion: all GSAP scroll animations
├── lib/                      ← LOGIC, no UI
│   ├── types.ts              Domain types: Product, OrderRequest, OrderStatus
│   ├── catalog.ts            Categories, image library, seed data, status labels
│   ├── store.ts              Data store (today: browser localStorage — see below)
│   ├── engraving.ts          Engraving positions, fonts, sizes + font-size calculation
│   ├── validation.ts         Contact validation, local date
│   ├── image.ts              Downscaling uploaded photos
│   └── site.ts               Business details (Instagram, phone, email)
└── types/model-viewer.d.ts   Teaches TypeScript the <model-viewer> tag
public/
├── img/                      Product and section photos (JPG)
└── models/                   3D models (GLB)
tests/                        Unit tests (Vitest)
```

## Concepts worth reading the code for

1. **Server vs. client components.** Files without `"use client"` (e.g. `Hero.tsx`, `Header.tsx`, `Marquee.tsx`) render on the server and send plain HTML, which is fast and good for SEO. Files with `"use client"` (e.g. `Catalog.tsx`, `OrderForm.tsx`) run in the browser too, because they use state, events or browser APIs.
2. **File-based routing.** `src/app/admin/page.tsx` *is* the `/admin` page. There is no router configuration.
3. **Components and props.** `ProductCard` is written once and rendered for every product. `Beams` takes `dark` and `seed` props.
4. **Lifting shared actions into Context.** "Cere ofertă" in the catalog, "Comandă o iesle" and "Trimite configurația în comandă" all call `requestOrder()` from `SiteProvider`, and the order form reacts to it.
5. **A data layer behind functions.** Components never touch `localStorage` directly; they call `addRequest()`, `saveProduct()` and so on from `lib/store.ts` and read data with `useStore()`. Swapping in a real database later means changing that one file.
6. **Effects done right.** Look at `OrderForm.tsx`: state that depends on a changed value is adjusted *during render*, and `useEffect` is kept for side effects only (scrolling, focus). ESLint's React rules enforce this.
7. **Third-party libraries in React.** GSAP runs inside `gsap.context()` and is reverted on unmount (`SiteMotion.tsx`). The `<model-viewer>` web component is loaded only in the browser with a dynamic `import()` (`Viewer3D.tsx`).
8. **next/font and next/image.** Fonts are self-hosted at build time. Photos are resized and served in modern formats automatically.

## Order flow (Person 3)

The order form validates with React Hook Form + Zod, shrinks reference photos in the browser and sends everything to a Server Action that uploads the photos (Supabase Storage), saves the order and emails the workshop (Resend). See [docs/persoana-3-comenzi.md](docs/persoana-3-comenzi.md) for the contracts with the database and storage work, and `.env.example` for the variables.

## Data: what is real and what is demo

- **Orders and products are stored in the visitor's browser** (`localStorage`, key `delemn-demo-v2`), exactly like the HTML prototype. Orders do **not** reach the workshop yet.
- **`/admin` has no login yet.** Anyone with the link can open it. It only sees the data in that same browser.
- **Photos are AI-generated placeholders** (Higgsfield), based on the kinds of work on the workshop's Instagram. Replace them with real photos, keeping the same file names in `public/img/`.
- **3D models are AI-generated** from one photo each, so the back sides are guessed. `dotart.glb` was built by hand, with the photo on the front only.
- **Phone and email** are placeholders in `src/lib/site.ts`.

## Suggested next steps

1. **Database**: PostgreSQL (Supabase or Neon) + Prisma. Re-implement `lib/store.ts` with server actions.
2. **Login for the owner**: Auth.js, protecting `/admin`.
3. **File storage** for reference photos and product images (Supabase Storage or Vercel Blob).
4. **Email notification** to the workshop when an order arrives (e.g. Resend).
5. **One page per product** (`src/app/catalog/[slug]/page.tsx`), for SEO and Instagram links.
6. **End-to-end tests** with Playwright, and **GitHub Actions** running lint + tests on every pull request.
7. **Deploy on Vercel**: import the GitHub repo and set `NEXT_PUBLIC_SITE_URL` (see `.env.example`).

## Design

| Colour | Hex |
|---|---|
| Ivory | `#F4F0E6` |
| Natural Oak | `#D1B997` |
| Wood | `#996D45` |
| Forest | `#414A39` |
| Espresso | `#211C18` |

Fonts: Cormorant Garamond (headings), Manrope (text). For engraving: Great Vibes, Caveat, Cinzel.
