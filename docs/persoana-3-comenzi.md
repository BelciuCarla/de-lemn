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
| `src/server/orders/memoryRepository.ts` | ⚠️ TEMPORAR: comenzi ținute în memoria serverului |
| `src/server/storage/referenceImages.ts` | Supabase Storage (bucket privat) + fallback local fără upload |
| `src/server/notifications/*` | Emailul prin Resend (textul e escapat) + fallback în log |
| `src/app/actions/orders.ts` | Server Action-ul apelat de formular |
| `src/components/sections/OrderForm.tsx` | Formularul (React Hook Form) |
| `src/components/order/ReferencePhotos.tsx` | Alegerea, micșorarea și previzualizarea pozelor |
| `tests/orderSchema.test.ts`, `orderFiles.test.ts`, `submitOrder.test.ts`, `newOrderEmail.test.ts` | 29 de teste noi |

## Ce trebuie să facă ceilalți ca să conectăm totul

### Persoana 1 (baza de date)
- Implementează `OrderRepository` din `src/server/orders/types.ts`, cu metoda `create(order: NewOrder): Promise<SavedOrder>`. Ea primește codul gata generat, salvează și aruncă o eroare dacă salvarea nu reușește.
- Schema `Order` are nevoie de câmpurile:
  - `code` (unic, indexat);
  - `name`, `contact`, `productType`, `size`, `message`;
  - `referenceImages` (listă de texte);
  - `status` (implicit `nou`);
  - `createdAt`.
- În `src/server/orders/services.ts` înlocuiește `memoryOrderRepository` cu implementarea ta (e marcat cu `TODO(Persoana 1)`).
- Pentru urmărire (Persoana 4): căutarea se face după `code` și **nu** trebuie să întoarcă `name`, `contact` sau pozele.

### Persoana 2 (autentificare + fișiere)
- Creează în Supabase un bucket **privat** numit `order-references`, sau alt nume pus în `SUPABASE_ORDER_IMAGES_BUCKET`.
- Pune `SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY` în `.env.local` și în Vercel.
- În admin, pozele unei comenzi se afișează cu `getReferenceImageUrl(path)` din `src/server/storage/referenceImages.ts`. Funcția dă un link semnat, valabil 1 oră. Pozele clienților nu sunt publice.
- Când adminul citește din baza de date, se poate șterge funcția temporară `addConfirmedOrderToDemo` din `src/lib/store.ts`. Ea există doar ca adminul de pe același dispozitiv să vadă comanda în demo.

### Persoana 4 (urmărire)
- Codurile noi au forma `DL-XXXXXX` (vezi `ORDER_CODE_PATTERN` în `src/server/orders/code.ts`).

## Configurare locală

```bash
cp .env.example .env.local   # completează valorile
npm install
npm run dev
```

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
