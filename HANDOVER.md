# Lunara — Phase 1 handover spec

Owner: Shamil (developer). Business user: the store owner ("admin"), who manages everything from her phone.
Goal: launch a catalogue website where customers browse and order through WhatsApp, with a data model ready for automatic payments (Razorpay) and shipping (Shiprocket) in phase 2.

---

## 1. Scope

### Phase 1 — build now
- Storefront: home, category listing, product page, search, about, contact, shipping & returns info.
- "Order on WhatsApp" button on every product (after choosing a variant) → opens `wa.me` with a prefilled message; the tap is logged.
- Admin panel (mobile-first): login, product + category management with photo/video upload, stock, banners, settings, order logging and order board, simple sales report.
- Orders are created manually by the admin after she has received payment on WhatsApp.

### Phase 2 — do NOT build now (but design for it)
Customer OTP login, cart, checkout, Razorpay, COD, Shiprocket, automated WhatsApp messages via a provider API, coupons, reviews, wishlist.

---

## 2. Architecture

```
Customers (phone browser) ──► Next.js storefront (SSR/ISR) ──► services ──► MongoDB Atlas
          │
          └── "Order on WhatsApp" ──► wa.me ──► Owner's WhatsApp Business app (manual)

Owner (phone) ──► /admin (Next.js) ──► /api/admin/* ──► services ──► MongoDB Atlas
                         └── signed upload ──► Cloudinary (photos, video)

Phase 2 (later): Razorpay, Shiprocket, SMS OTP, WhatsApp API → webhooks → same services
```

One Next.js app on Vercel. Modules: `catalog`, `inventory`, `orders`, `whatsapp`, `admin`, `cms`. Phase 2 adds `auth`, `cart`, `payments`, `shipping`, `coupons`, `notifications`.

---

## 3. Folder structure

```
lunara/
  src/
    app/
      (shop)/
        page.tsx                      home
        c/[slug]/page.tsx             category listing
        p/[slug]/page.tsx             product page
        search/page.tsx
        about/ contact/ shipping-returns/
      (admin)/admin/
        login/page.tsx
        page.tsx                      dashboard
        products/ (list, new, [id])
        categories/
        orders/ (board, new, [id])
        banners/
        settings/
        reports/
      api/
        products/route.ts             GET list
        products/[slug]/route.ts      GET detail
        categories/route.ts
        wa-click/route.ts             POST
        admin/...                     see §7
    modules/
      catalog/      model.ts service.ts schemas.ts code.ts
      inventory/    service.ts
      orders/       model.ts service.ts schemas.ts status-machine.ts number.ts
      whatsapp/     link.ts clicks.model.ts clicks.service.ts
      admin/        model.ts auth.ts audit.model.ts audit.service.ts
      cms/          banner.model.ts settings.model.ts service.ts
    lib/            db.ts money.ts phone.ts errors.ts logger.ts rate-limit.ts cloudinary.ts session.ts
    components/     ui/ shop/ admin/
  middleware.ts
  scripts/seed.ts
  .env.example
  CLAUDE.md
  HANDOVER.md
```

---

## 4. Environment variables

```
MONGODB_URI=
JWT_SECRET=                      # 32+ random bytes
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NEXT_PUBLIC_SITE_URL=            # e.g. https://lunara.in
SEED_OWNER_EMAIL=
SEED_OWNER_PASSWORD=
SENTRY_DSN=                      # optional
# Phase 2 (leave unset now): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET,
# SHIPROCKET_EMAIL, SHIPROCKET_PASSWORD, SMS_PROVIDER_KEY, WHATSAPP_API_KEY
```

The WhatsApp number, UPI ID and shipping fee live in the `settings` collection (editable in admin), not in env.

---

## 5. Data model (Mongoose)

All money in paise (integer). All phones E.164. Timestamps on every collection.

### admins
```ts
{ name: string; email: string (unique, lowercase); passwordHash: string; role: 'owner' | 'staff'; lastLoginAt?: Date }
```

### categories
```ts
{ name: string; slug: string (unique); codePrefix: string (unique, 1–2 letters, e.g. 'E' earrings, 'C' chains, 'B' bangles, 'R' rings, 'A' anklets, 'S' sets);
  parentId?: ObjectId; image?: Image; sortOrder: number; isActive: boolean }
```

### products
```ts
type Image = { publicId: string; url: string; alt?: string; width?: number; height?: number };
{
  title: string; slug: string (unique);
  code: string (unique)            // 'LN-E104' = 'LN-' + category.codePrefix + counter; customers quote it on WhatsApp
  description: string; categoryId: ObjectId; tags: string[];
  material?: string; isAntiTarnish: boolean;
  images: Image[];                  // first = cover
  video?: { publicId: string; url: string };
  price: number;                    // paise, default price
  compareAtPrice?: number;          // paise, shows strike-through
  variants: { sku: string (unique); size?: string; color?: string; price?: number; stock: number }[];  // always ≥1 variant; single-variant products get one default variant
  weightGrams: number;              // required: Shiprocket needs it in phase 2
  dimensionsCm?: { l: number; b: number; h: number };
  isActive: boolean; isFeatured: boolean; isNewArrival: boolean;
  seo?: { title?: string; description?: string };
  soldCount: number;
}
// indexes: slug unique, code unique, variants.sku unique, {categoryId, isActive}, text index on title + tags + code
```

### orders (phase-2-ready — keep every field even if phase 1 leaves it empty)
```ts
{
  orderNumber: string (unique);     // 'LUN-10001' from counters
  source: 'whatsapp' | 'website';   // phase 1 always 'whatsapp'
  userId?: ObjectId;                // phase 2
  customer: { name: string; phone: string /*E.164*/; email?: string };
  address: { name: string; phone: string; line1: string; line2?: string; city: string; district?: string; state: string; pincode: string; country: 'IN' };
  items: { productId: ObjectId; sku: string; code: string; title: string; image?: string; variantLabel?: string; price: number; qty: number }[];   // snapshot
  subtotal: number; discount: number; shippingFee: number; codFee: number; total: number;
  couponCode?: string;              // phase 2
  paymentMethod: 'upi_manual' | 'bank_transfer' | 'cash' | 'razorpay' | 'cod';
  payment: {
    provider: 'manual' | 'razorpay';
    providerOrderId?: string; providerPaymentId?: string;   // phase 2
    reference?: string;             // UTR / note in phase 1
    status: 'pending' | 'paid' | 'failed' | 'refunded';
    paidAt?: Date;
  };
  status: OrderStatus;
  statusHistory: { status: OrderStatus; at: Date; by: 'admin' | 'system' | 'webhook'; adminId?: ObjectId; note?: string }[];
  shipping: {
    carrier?: 'india_post' | 'shiprocket';
    shipmentId?: string; courierName?: string;              // phase 2
    trackingNumber?: string; trackingUrl?: string;
    postedAt?: Date; deliveredAt?: Date;
  };
  notes?: string;
}
// indexes: orderNumber unique, {status, createdAt}, customer.phone, userId, shipping.trackingNumber,
//          payment.providerPaymentId unique sparse
```

### whatsappClicks
```ts
{ productId: ObjectId; sku?: string; page: string; referrer?: string; userAgent?: string; at: Date }
```

### banners
```ts
{ image: Image; mobileImage?: Image; link?: string; position: 'home_hero' | 'home_strip'; sortOrder: number; isActive: boolean }
```

### settings (single document)
```ts
{
  storeName: string; whatsappNumber: string /*E.164*/; whatsappMessageTemplate: string;
  upiId?: string; upiQrImage?: Image;
  shippingFee: number; freeShippingAbove?: number;          // paise; values decided by owner
  contact: { email?: string; phone?: string; address?: string; instagram?: string };
  lowStockThreshold: number;                                 // default 2
  // phase 2: codFee, codMaxOrderValue, codEnabled
}
```

### auditLogs
```ts
{ adminId: ObjectId; action: string; entity: 'product' | 'order' | 'category' | 'settings' | 'banner'; entityId: ObjectId; before?: object; after?: object; at: Date }
```

### counters
```ts
{ name: string (unique); seq: number }   // 'order' starts at 10000; 'product:E', 'product:C' … per prefix start at 100
```

### Phase 2 will add (do not create now)
`users`, `otps`, `carts`, `payments` (raw Razorpay events), `coupons`. No phase 1 collection changes.

---

## 6. Order status machine

```ts
type OrderStatus = 'pending_payment' | 'confirmed' | 'packed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned';
```

| From | Allowed to | Used in |
|---|---|---|
| (create) | `confirmed` (phase 1 manual / phase 2 COD), `pending_payment` (phase 2 Razorpay) | both |
| pending_payment | confirmed, cancelled | phase 2 |
| confirmed | packed, cancelled | phase 1 |
| packed | shipped, confirmed (undo) | phase 1 |
| shipped | out_for_delivery, delivered, returned | phase 1 (OFD is phase 2) |
| out_for_delivery | delivered, returned | phase 2 |
| delivered | returned | phase 1 |
| cancelled, returned | — (terminal) | both |

`orders.changeStatus(orderId, to, { by, adminId?, note?, restock? })` must:
1. Load the order, check the transition is allowed, else throw `INVALID_TRANSITION`.
2. Run inside a Mongo transaction.
3. Stock: decrement when entering `confirmed` from create or `pending_payment`; restore when entering `cancelled` from `confirmed`/`packed`, or `returned` (unless `restock: false`).
4. Set side fields: `shipped` requires `shipping.trackingNumber` + sets `postedAt`; `delivered` sets `deliveredAt`; increment `soldCount` on `delivered`, decrement on `returned`.
5. Push to `statusHistory` and write an `auditLogs` entry.

`orders.createManualOrder(input, adminId)` (phase 1): validates items by code/sku, snapshots titles and prices from the DB (admin may override price per line with a reason in notes), computes totals with `settings.shippingFee`, sets `payment = { provider: 'manual', status: 'paid', reference, paidAt: now }`, creates with status `confirmed`, decrements stock in the same transaction. If any variant is short of stock → return `INSUFFICIENT_STOCK` with the SKUs so the UI can warn; allow `force: true` from the owner to proceed (stock floors at 0 and is flagged).

---

## 7. API routes

### Public (phase 1)
| Method | Route | Notes |
|---|---|---|
| GET | `/api/products?category=&q=&min=&max=&antiTarnish=&sort=new|price_asc|price_desc|popular&page=` | 24 per page, active only |
| GET | `/api/products/[slug]` | |
| GET | `/api/categories` | tree |
| POST | `/api/wa-click` | `{ productId, sku?, page }`; rate-limit by IP; returns `{ url }` built server-side from settings |

### Admin (phase 1, all require admin session)
| Method | Route |
|---|---|
| POST | `/api/admin/login`, `/api/admin/logout` (login rate-limited: 5 / 15 min / IP) |
| GET, POST | `/api/admin/products`; GET, PATCH, DELETE (soft: `isActive=false`) `/api/admin/products/[id]` |
| PATCH | `/api/admin/products/[id]/stock` `{ sku, stock }` |
| CRUD | `/api/admin/categories`, `/api/admin/banners` |
| POST | `/api/admin/uploads/sign` → Cloudinary signature (folder `lunara/products`) |
| GET | `/api/admin/orders?status=&q=&page=` (q matches orderNumber, phone, name, tracking) |
| POST | `/api/admin/orders` → `createManualOrder` |
| GET, PATCH | `/api/admin/orders/[id]` (address, notes, tracking — not status) |
| POST | `/api/admin/orders/[id]/status` `{ to, note?, trackingNumber?, restock? }` → `changeStatus` |
| GET | `/api/admin/reports/sales?from=&to=` → orders count, revenue, top products, by status |
| GET | `/api/admin/reports/wa-clicks?from=&to=` → taps per product |
| GET, PATCH | `/api/admin/settings` |

### Phase 2 (reserve the paths, do not build)
`/api/auth/otp/*`, `/api/cart`, `/api/checkout/quote`, `/api/orders`, `/api/payments/verify`, `/api/webhooks/razorpay`, `/api/webhooks/shiprocket`, `/api/shipping/serviceability`.

---

## 8. Key behaviours

### WhatsApp link (`modules/whatsapp/link.ts`)
- `https://wa.me/<number without +>?text=<encodeURIComponent(message)>`
- Default template (editable in settings):
  `Hi Lunara, I'd like to order:\n{title} ({code}){variant}\nPrice: {price}\n{url}`
- Built on the server from current DB price (never from the client).
- Product page: variant must be selected first if the product has more than one. Sold-out variants are disabled; if all are sold out, button becomes "Ask on WhatsApp" with an availability message.
- Also a floating WhatsApp button on all shop pages with a general enquiry message.

### Tracking message (admin)
On a `shipped` order, a "Send tracking on WhatsApp" button opens `wa.me/<customer phone>` with:
`Hi {name}, your Lunara order {orderNumber} has been posted. India Post tracking number: {trackingNumber}. Track here: https://www.indiapost.gov.in` (link configurable in settings).

### Product codes
`LN-` + category `codePrefix` + next counter value (`product:<prefix>`), e.g. `LN-E104`. Generated on create, never changed.

### Images
- Signed direct upload from the browser to Cloudinary; store `publicId` + `url`.
- Render with `next/image` + Cloudinary loader (`f_auto,q_auto,w_<size>`).
- Admin: pick multiple photos from phone gallery, drag to reorder, first is cover.

### SEO
- `generateMetadata` per product/category; Open Graph image = cover photo (WhatsApp/Instagram previews matter).
- `sitemap.ts`, `robots.ts`, Product JSON-LD (price in INR, availability from stock).
- ISR: product and category pages `revalidate` on admin save via `revalidatePath`.

---

## 9. UI requirements

### Storefront (mobile-first)
- Home: hero banner carousel, category tiles, New arrivals, Best sellers (by `soldCount`), Anti-tarnish highlight, Instagram link.
- Listing: grid 2 columns on mobile, filters (price range, anti-tarnish, sort) in a bottom sheet.
- Product: swipeable gallery + video, price with strike-through, variant chips, stock badge ("Only 2 left"), "Order on WhatsApp" sticky bottom button, description, shipping & returns note.
- Fast: LCP < 2.5s on 4G; no client-side data fetching for first render.
- Design direction: elegant, light, gold accents; brand assets pending (see §12) — use CSS variables for colours and fonts so they can be swapped.

### Admin (mobile-first, used by a non-technical owner)
- Bottom nav: Orders · Products · Add · Reports · Settings.
- Orders board: tabs by status with counts; each card shows order number, name, total, age; big buttons for the next status.
- New order form: product search by code/title with variant picker, customer name + phone, address with "paste full address" textarea that the owner can split, payment method + reference, shipping fee prefilled, total computed live.
- Product form: photos first, then title, category, price, compare-at, variants table (size/colour/stock), weight, toggles. Save → live within seconds.
- Low-stock list on the dashboard (`stock <= settings.lowStockThreshold`).
- Simple English labels; confirm dialogs for cancel/return.

---

## 10. Milestones (do in order; stop after each)

**M1 — Foundation**
Next.js + TS + Tailwind + ESLint/Prettier, `lib/db.ts` (cached connection), `lib/money.ts`, `lib/phone.ts`, `lib/errors.ts`, Zod setup, Vitest, `.env.example`, `scripts/seed.ts` (categories with prefixes, settings, owner admin).
✅ `pnpm dev` runs, `pnpm seed` works, unit tests for money/phone pass.

**M2 — Data models + services**
All §5 models with indexes; `catalog`, `inventory`, `orders` (incl. `status-machine.ts`, `changeStatus`, `createManualOrder`, order numbers), `whatsapp/link.ts`, audit service.
✅ Vitest covers: every allowed/blocked transition, stock decrement/restore, insufficient stock, order totals, product code generation, WhatsApp message building.

**M3 — Admin auth + product management**
Login, middleware guard, session, Cloudinary signed upload, category CRUD, product list/create/edit with variants and photo upload, stock edit.
✅ Owner can add a product with 4 photos from a phone and see it in the DB.

**M4 — Storefront**
Home, category, product, search, info pages, WhatsApp button + click logging, SEO (metadata, sitemap, JSON-LD), ISR revalidation.
✅ Product page opens WhatsApp with the correct prefilled message; Lighthouse mobile ≥ 90 performance and SEO.

**M5 — Admin orders**
New order form, orders board, order detail, status buttons via `changeStatus`, tracking number entry, "Send tracking on WhatsApp".
✅ Full flow: log order → stock drops → packed → shipped with tracking → delivered; cancel restores stock.

**M6 — Banners, settings, reports, polish**
Banner management, settings page, sales + WhatsApp-tap reports, low-stock list, Sentry, nightly backup script (mongodump → cloud storage), 404/500 pages.
✅ Owner can run the store end to end from her phone.

**M7 — Launch**
Vercel production, custom domain, Atlas production cluster (Mumbai), seed real categories, upload real catalogue, test on 3 real phones.

---

## 11. Phase 2 readiness checklist (verify before launch)
- [ ] `orders` schema has every field in §5, including payment/shipping sub-documents.
- [ ] One `OrderStatus` list; no code writes `status` outside `changeStatus()`.
- [ ] `statusHistory.by` supports `'webhook'`.
- [ ] Phones stored E.164 (so phase 2 OTP accounts can claim past orders by phone).
- [ ] Every product has `weightGrams`.
- [ ] Address has name, phone, line1, city, state, pincode (Shiprocket required fields).
- [ ] Money in paise (Razorpay uses paise).
- [ ] `payment.providerPaymentId` unique sparse index exists.

---

## 12. Open decisions (keep configurable; defaults in brackets)
- Shipping fee and free-shipping threshold [settings, owner decides].
- Payment in phase 1: UPI ID only or QR as well [both supported in settings].
- Category code prefixes [E, C, B, R, A, S].
- Domain, logo, colours, fonts [CSS variables, placeholder brand].
- When to start phase 2 [business decision].

---

## 13. Out of scope for phase 1
Customer accounts, cart, checkout, online payments, COD, courier integration, automated WhatsApp, coupons, reviews, wishlist, Malayalam UI, native app, international shipping.

---

## 14. First prompt to give Claude Code

> Read `CLAUDE.md` and `HANDOVER.md` fully. Then start milestone M1 from HANDOVER.md §10. Before writing code, list the packages you will install and the files you will create, and wait for my OK. After M1, run lint, typecheck and tests, summarise what was built, and stop.

Then for each next milestone:

> Continue with M2 from HANDOVER.md §10. Follow CLAUDE.md conventions. Stop after it and summarise.
