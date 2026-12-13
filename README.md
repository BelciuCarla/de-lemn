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
│   ├── store.ts              Browser client for the PostgreSQL data API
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
5. **A data layer behind functions.** The browser calls the public API through `lib/store.ts`; the admin API uses `src/server/admin/repository.ts`. Prisma persists both to PostgreSQL.
6. **Effects done right.** Look at `OrderForm.tsx`: state that depends on a changed value is adjusted *during render*, and `useEffect` is kept for side effects only (scrolling, focus). ESLint's React rules enforce this.
7. **Third-party libraries in React.** GSAP runs inside `gsap.context()` and is reverted on unmount (`SiteMotion.tsx`). The `<model-viewer>` web component is loaded only in the browser with a dynamic `import()` (`Viewer3D.tsx`).
8. **next/font and next/image.** Fonts are self-hosted at build time. Photos are resized and served in modern formats automatically.

## Order flow (Person 3)

The order form validates with React Hook Form + Zod, shrinks reference photos in the browser and sends everything to a Server Action that uploads the photos (Supabase Storage), saves the order and emails the workshop (Resend). See [docs/persoana-3-comenzi.md](docs/persoana-3-comenzi.md) for the contracts with the database and storage work, and `.env.example` for the variables. With `DATABASE_URL` set, the Server Action saves orders in the same PostgreSQL `Order` table as `POST /api/orders` (so the admin panel and tracking see them); its tracking codes are short, e.g. `DL-7K3M9Q`.

## Product pages

Every product has a page at `/produs/<slug>` with photos, the 3D model and a measured 2D plan drawn from `src/lib/drawings.ts` (standard sizes in mm, to be confirmed by the workshop).

## PostgreSQL setup

Create a PostgreSQL database on Supabase or Neon. Copy `.env.example` to `.env`
and configure `DATABASE_URL` (application connection, usually pooled) and
`DIRECT_URL` (direct connection for Prisma migrations and seed). Never commit
credentials. Configure the admin authentication and Supabase Storage variables in
the same example if those features are needed.

```bash
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

`db:deploy` applies committed migrations to the selected database. For schema
changes during development use `npm run db:migrate -- --name description`.
The seed adds the demo catalog only when the product table is empty; it does not
create demo orders or reset existing data.

## Data contract

The domain types are in `src/lib/types.ts`. The Prisma schema uses database
names `category`, `image`, `description` and enum `in_lucru`; the API
uses the existing UI names `cat`, `img`, `desc` and status `în lucru`.
Products may include an optional `priceLabel` string (for example `400 lei`); an empty value is displayed as “Preț la cerere”. Orders retain the requested product name as text, so custom requests and
existing orders survive product edits or deletion.

Public endpoints (JSON):

- `GET /api/products` returns `{ products: Product[] }`.
- `POST /api/orders` accepts `{ name, contact, type, quantity, size, msg, imgs }`
  and returns HTTP 201 with `{ order: { id, date, type, status } }`.
  Quantity is a positive integer and defaults to 1 if omitted. Images are currently JPEG/PNG/WebP data URLs, up to six and 2 MB per request.
  The ID is an unguessable tracking code; save it for the client.
- `GET /api/orders/{id}` returns `{ order: { id, date, type, status } }`.
  Contact details, message and images are only available in the admin API.

Authenticated admin endpoints already used by the panel:

- `GET /api/admin/products`, `POST /api/admin/products`,
  `PUT /api/admin/products/{id}`, `DELETE /api/admin/products/{id}`.
- `GET /api/admin/orders`, `PATCH /api/admin/orders/{id}` with
  `{ status }`, and `DELETE /api/admin/orders/{id}`.

Status values are `nou`, `discutat`, `în lucru`, `gata`. Responses
normally contain `{ product }`, `{ products }`, `{ order }`, `{ orders }`
or `{ ok: true }`; errors use `{ error: string }` with an HTTP error status
(400 invalid input, 401/403 access denied, 404 missing, 413 too large, 500
server error). Admin operations require an authenticated session. The
server-only repository exports `listProducts`, `saveProduct`,
`deleteProduct`, `listOrders`, `updateOrderStatus` and `deleteOrder`;
browser code must use API routes, not import the repository.

Photos and 3D models in the demo catalog are placeholders; contact details in
`src/lib/site.ts` also need to be completed.
## Design

| Colour | Hex |
|---|---|
| Ivory | `#F4F0E6` |
| Natural Oak | `#D1B997` |
| Wood | `#996D45` |
| Forest | `#414A39` |
| Espresso | `#211C18` |

Fonts: Cormorant Garamond (headings), Manrope (text). For engraving: Great Vibes, Caveat, Cinzel.
