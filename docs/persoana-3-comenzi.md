# Persoana 3 — formularul de comandă și fluxul de solicitare

Branch: `feat/order-form`

## Ce face acum

1. Clientul completează formularul. Validarea rulează în browser (React Hook Form + Zod) cu **aceeași schemă** ca pe server (`src/lib/orders/schema.ts`). Erorile apar sub fiecare câmp, iar focusul merge pe primul câmp greșit.
2. Pozele de referință (maxim 6, JPG/PNG/WEBP) sunt **micșorate în browser** (latura maximă 1600 px), cu previzualizare și buton de ștergere. Limita totală e 4 MB, sub limita de 4,5 MB a Vercel.
3. La trimitere, un **Server Action** (`src/app/actions/orders.ts`) face, pe server, în ordine:
   1. validează din nou câmpurile;
   2. verifică pozele: numărul, mărimea și **conținutul real al fișierului**, ca un `.exe` redenumit în `.jpg` să fie respins;
   3. încarcă pozele în stocare;
   4. salvează comanda;
   5. trimite email lui Markus.
4. **Confirmarea și codul apar doar după ce salvarea a reușit.** Codurile sunt aleatorii (`DL-7K3M9Q`), nu secvențiale, ca nimeni să nu poată ghici comenzile altora.
5. Dacă **emailul eșuează, comanda rămâne salvată**: eroarea se scrie doar în logul serverului.
6. Stări tratate:
   - **se trimite**: butonul arată „Se trimite…”, iar câmpurile sunt blocate;
   - **succes**;
   - **eroare de validare**: mesajele apar sub câmpuri;
   - **stocare indisponibilă**: comanda nu se salvează, iar clientul e anunțat;
   - **salvare eșuată**: pozele deja încărcate se șterg;
   - **fără internet**: mesaj și buton „Încearcă din nou”.
7. Precompletarea din catalog, de la „Comandă o iesle” și din configuratorul de gravură funcționează ca înainte.
8. Anti-spam: un câmp ascuns (`website`). Boții îl completează, oamenii nu-l văd.

## Fișiere

| Fișier | Rol |
|---|---|
| `src/lib/orders/schema.ts` | Schema Zod comună, limitele câmpurilor și mesajele în română |
| `src/lib/orders/files.ts` | Regulile pentru poze (tipuri, mărimi) și verificarea conținutului |
| `src/server/orders/types.ts` | **Contractele cu restul echipei**: `OrderRepository`, `ReferenceImageStorage`, `OrderNotifier` |
| `src/server/orders/submitOrder.ts` | Logica de trimitere, testabilă (primește serviciile ca parametru) |
| `src/server/orders/services.ts` | **Singurul loc** unde se aleg implementările (după variabilele de mediu) |
| `src/server/orders/code.ts` | Generarea codurilor de comandă |
| `src/server/orders/prismaRepository.ts` | Salvarea comenzii în PostgreSQL prin Prisma (primește clientul Prisma al Persoanei 1) |
| `src/server/orders/memoryRepository.ts` | ⚠️ TEMPORAR: comenzi ținute în memoria serverului, până se leagă baza de date |
| `src/server/storage/referenceImages.ts` | Supabase Storage (bucket privat) + fallback local fără upload |
| `src/server/notifications/*` | Emailul prin Resend (textul e escapat) + fallback în log |
| `src/app/actions/orders.ts` | Server Action-ul apelat de formular |
| `src/components/sections/OrderForm.tsx` | Formularul (React Hook Form) |
| `src/components/order/ReferencePhotos.tsx` | Alegerea, micșorarea și previzualizarea pozelor |
| `tests/orderSchema.test.ts`, `orderFiles.test.ts`, `submitOrder.test.ts`, `newOrderEmail.test.ts`, `prismaRepository.test.ts` | Testele fluxului de comandă |

## Contractul cu Persoana 1 (Prisma + PostgreSQL) și cu Persoana 2

Totul e o singură aplicație Next.js. Baza de date (PostgreSQL pe Supabase) se folosește prin **Prisma**, direct din codul de server, fără un API separat.

### Cine face ce la o comandă nouă
| Pas | Unde |
|---|---|
| Câmpul anti-spam, validarea câmpurilor și a pozelor | Persoana 3 (`submitOrder`) |
| Urcarea pozelor în bucket-ul privat `order-references` | Persoana 3, în bucket-ul configurat de Persoana 2 |
| Generarea codului aleatoriu `DL-XXXXXX` | Persoana 3 |
| **Salvarea** | Persoana 3 cheamă `prisma.order.create()` pe clientul Prisma al Persoanei 1 |
| Emailul către Markus | Persoana 3 (Resend), doar după salvare |

### Ce are nevoie Persoana 3 de la Persoana 1
1. **Modelul `Order`** în `prisma/schema.prisma`, cu numele de câmpuri din `OrderRequest` (`src/lib/types.ts`), ca adminul și urmărirea să citească aceleași nume:

```prisma
model Order {
  id        String   @id            // codul public aleatoriu, ex. "DL-7K3M9Q"
  date      String                  // "YYYY-MM-DD", ora României
  name      String
  contact   String
  type      String
  size      String   @default("")
  msg       String   @default("")
  imgs      String[]                // căi în bucket-ul privat, nu URL-uri publice
  status    String   @default("nou") // "nou" | "discutat" | "în lucru" | "gata"
  createdAt DateTime @default(now())
}
```
   Dacă Persoana 1 alege alte nume sau un `enum` pentru `status`, se schimbă doar `src/server/orders/prismaRepository.ts`. Un `enum` nu poate conține spații, deci `în lucru` ar deveni de exemplu `in_lucru`; codul acceptă deja varianta asta.
2. **Clientul Prisma exportat** dintr-un fișier de server, de exemplu `src/server/db.ts` cu `export const prisma = …`.
3. Apoi, în `src/server/orders/services.ts` (marcat cu `TODO(Persoana 1)`):
   ```ts
   import { prisma } from "@/server/db";
   const repository = prismaOrderRepository(prisma);
   ```
   `prismaRepository.ts` nu importă Prisma singur: primește clientul ca parametru. De aceea codul Persoanei 3 nu atinge schema și nu intră în conflict cu munca Persoanei 1.

### Ce scrie Persoana 3 în baza de date
- `id`: codul aleatoriu generat de Persoana 3. Dacă există deja, Prisma aruncă o eroare, iar clientul primește „încearcă din nou”.
- `date`: data în ora României.
- `imgs`: **căi** în bucket-ul privat. Doar în dezvoltare, fără Supabase, pot fi `data:image/...`.
- `status` și `createdAt` vin din valorile implicite ale bazei de date.

### Regulile de validare (`src/lib/orders/schema.ts`)
Le aplică Persoana 3 înainte de salvare, în browser și pe server. Tabelul e pentru cine afișează sau editează comenzile.

| Câmp | Obligatoriu | Maxim caractere | Altele |
|---|---|---|---|
| `name` | da | 80 | |
| `contact` | da | 120 | email valid **sau** telefon cu cel puțin 9 cifre |
| `type` | da | 120 | |
| `size` | nu | 80 | |
| `msg` | nu | 2000 | |
| `imgs` | nu | maxim 6 elemente | |

### Stadiile comenzii
Valorile sunt cele din `src/lib/types.ts`: `nou`, `discutat`, `în lucru`, `gata`.

### Pentru Persoana 4 (urmărire)
- Căutarea după cod întoarce **doar** `id`, `date`, `type` și `status` (de exemplu cu `select` în Prisma). Nu întoarce numele, contactul, mesajul sau pozele.
- Codurile noi au forma `DL-XXXXXX` (vezi `ORDER_CODE_PATTERN` în `src/server/orders/code.ts`). Sunt aleatorii, ca să nu poată fi ghicite. Codurile vechi din demo (`DL-1001`) pot rămâne valide; căutarea nu ține cont de litere mari sau mici.

### Pentru Persoana 2 (fișiere și admin)
- Creează în Supabase un bucket **privat** numit `order-references`, sau alt nume pus în `SUPABASE_ORDER_IMAGES_BUCKET`.
- Pune `SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY` în `.env.local` și în Vercel.
- Pozele de produs și fișierele `.glb` pot sta într-un bucket public, cu URL-uri `https://` salvate în baza de date. Pozele clienților **nu**: în admin se afișează cu `getReferenceImageUrl(path)` din `src/server/storage/referenceImages.ts`, care dă un link semnat, valabil 1 oră.
- `src/lib/catalog.ts` și `src/components/admin/RequestsList.tsx` trebuie să accepte și URL-uri `https://`, nu doar `data:image/` și cheile locale.
- Când adminul citește din baza de date (Prisma), se poate șterge `addConfirmedOrderToDemo` din `src/lib/store.ts`.

## Configurare locală

```bash
cp .env.example .env.local   # completează valorile
npm install
npm run dev
```

Pentru salvarea în baza de date:
- `DATABASE_URL`, pe care îl stabilește Persoana 1, după ce leagă clientul Prisma în `services.ts`.

Fără variabile, totul merge în **mod temporar**:
- comenzile stau în memoria serverului;
- pozele nu se urcă nicăieri;
- emailul nu pleacă.

Serverul scrie în consolă ce lipsește.

### Testarea emailului
1. Fă cont pe https://resend.com și creează o cheie API.
2. Pune în `.env.local`:
   - `RESEND_API_KEY`;
   - `ORDER_NOTIFICATION_TO`, cu adresa contului Resend.
3. Trimite o comandă din site.
4. Cu expeditorul `onboarding@resend.dev`, Resend livrează doar către adresa contului. Pentru emailul real al lui Markus, verifică un domeniu în Resend și schimbă `ORDER_NOTIFICATION_FROM`.

## Verificări

```bash
npm run lint && npm run typecheck && npm test && npm run build
```
