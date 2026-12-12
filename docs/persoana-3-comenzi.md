# Persoana 3 — formularul de comandă și fluxul de solicitare

Branch: `feature/persoana-3-comenzi`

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
| `src/server/orders/httpRepository.ts` | Salvarea comenzii prin API-ul Go (`POST /orders`) |
| `src/server/orders/memoryRepository.ts` | ⚠️ TEMPORAR: comenzi ținute în memoria serverului, când API-ul Go nu e configurat |
| `src/server/storage/referenceImages.ts` | Supabase Storage (bucket privat) + fallback local fără upload |
| `src/server/notifications/*` | Emailul prin Resend (textul e escapat) + fallback în log |
| `src/app/actions/orders.ts` | Server Action-ul apelat de formular |
| `src/components/sections/OrderForm.tsx` | Formularul (React Hook Form) |
| `src/components/order/ReferencePhotos.tsx` | Alegerea, micșorarea și previzualizarea pozelor |
| `tests/orderSchema.test.ts`, `orderFiles.test.ts`, `submitOrder.test.ts`, `newOrderEmail.test.ts`, `httpRepository.test.ts` | Testele fluxului de comandă |

## Contractul cu backend-ul Go (Persoana 1) și cu Persoana 2

Backend-ul e un API REST/JSON în Go + PostgreSQL. Partea de comenzi folosește doar `POST /orders`. Restul rutelor sunt pentru site, admin și urmărire.

### Cine face ce la o comandă nouă
| Pas | Unde |
|---|---|
| Câmpul anti-spam, validarea câmpurilor și a pozelor | Next.js (acest cod) |
| Urcarea pozelor în bucket-ul privat `order-references` | Next.js |
| Generarea codului aleatoriu `DL-XXXXXX` | Next.js |
| **Validarea din nou, cu aceleași reguli, și salvarea** | **Go** |
| Emailul către Markus | Next.js (Resend), doar după ce Go a salvat |

Go **nu** trimite și el email, ca să nu plece de două ori.

### `POST /orders`
Header-e:
- `Content-Type: application/json`;
- `X-Internal-Key: <ORDERS_API_INTERNAL_KEY>`. Fără el, sau cu o valoare greșită, Go răspunde `401`. Așa, comenzile intră doar prin serverul Next.js, unde sunt câmpul anti-spam și verificarea pozelor.

Corpul cererii:
```json
{
  "code": "DL-7K3M9Q",
  "name": "Ana",
  "contact": "ana@exemplu.ro",
  "productType": "Iesle din lemn",
  "size": "60 cm",
  "message": "Pentru Crăciun",
  "referenceImages": ["2026-12-12/DL-7K3M9Q/1-<uuid>.jpg"]
}
```
- `code` e generat de Next.js. Go îl salvează ca atare (coloană unică). Dacă există deja, răspunde `409`.
- `referenceImages` sunt **căi** în bucket-ul privat, nu URL-uri publice. Doar în dezvoltare, fără Supabase, pot fi `data:image/...`.

Răspuns `201`:
```json
{ "code": "DL-7K3M9Q", "status": "nou", "createdAt": "2026-12-12T10:00:00Z" }
```
Poate întoarce și comanda întreagă. Câmpurile lipsă se completează cu ce s-a trimis.

Erori: `{ "error": "mesaj" }`, opțional cu `"fields": { "contact": "mesaj" }`, plus status HTTP: `400`, `401`, `409`, `500`.

### Regulile de validare (aceleași ca în `src/lib/orders/schema.ts`)
Textele se curăță de spații la capete înainte de verificare.

| Câmp | Obligatoriu | Maxim caractere | Altele |
|---|---|---|---|
| `name` | da | 80 | |
| `contact` | da | 120 | email valid **sau** telefon cu cel puțin 9 cifre |
| `productType` | da | 120 | |
| `size` | nu | 80 | |
| `message` | nu | 2000 | |
| `referenceImages` | nu | maxim 6 elemente | |

### Stadiile comenzii
Valorile din API sunt cele din site: `nou`, `discutat`, `în lucru`, `gata`. Codul acceptă și variantele fără diacritice (`new`, `discussed`, `in_progress`, `ready`), dacă echipa le preferă.

### Pentru Persoana 4 (urmărire)
- `GET /orders/:code` întoarce **doar** `code`, `createdAt`, `productType` și `status`. Nu întoarce `id`-ul intern, numele, contactul sau pozele.
- Codurile au forma `DL-XXXXXX` (vezi `ORDER_CODE_PATTERN` în `src/server/orders/code.ts`). Sunt aleatorii, ca să nu poată fi ghicite.

### Pentru Persoana 2 (fișiere și admin)
- Creează în Supabase un bucket **privat** numit `order-references`, sau alt nume pus în `SUPABASE_ORDER_IMAGES_BUCKET`.
- Pune `SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY` în `.env.local` și în Vercel.
- Pozele de produs și fișierele `.glb` pot sta într-un bucket public, cu URL-uri `https://` salvate în baza de date. Pozele clienților **nu**: în admin se afișează cu `getReferenceImageUrl(path)` din `src/server/storage/referenceImages.ts`, care dă un link semnat, valabil 1 oră.
- `src/lib/catalog.ts` și `src/components/admin/RequestsList.tsx` trebuie să accepte și URL-uri `https://`, nu doar `data:image/` și cheile locale.
- De decis: cum verifică Go tokenul de admin emis de Auth.js (JWT cu un secret comun sau apeluri prin serverul Next.js).
- Când adminul citește din API, se poate șterge `addConfirmedOrderToDemo` din `src/lib/store.ts`.

## Configurare locală

```bash
cp .env.example .env.local   # completează valorile
npm install
npm run dev
```

Pentru salvarea în baza de date, pune în `.env.local`:
- `ORDERS_API_URL`, adresa API-ului Go, de exemplu `http://localhost:8080`;
- `ORDERS_API_INTERNAL_KEY`, aceeași cheie secretă pe care o are și Go.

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
