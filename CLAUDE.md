# Lunara — Claude Code instructions

Lunara is an online jewellery store for an existing family business in Kerala (artificial / fashion jewellery: earrings, chains, bangles, rings, anklets, sets). The full spec is in `HANDOVER.md`; read it before starting any milestone.

## Current phase: Phase 1 (WhatsApp ordering)
- The website is a catalogue. "Order on WhatsApp" opens the owner's WhatsApp Business chat with a prefilled message (wa.me link).
- The owner (admin) collects payment by UPI/bank manually, logs the order in the admin panel, packs it and posts it by India Post.
- NO cart, checkout, customer login, Razorpay, COD, Shiprocket or WhatsApp API in phase 1. Do not build them.
- BUT the data model must be phase-2-ready (see "Phase 2 readiness rules" below). Never simplify the order schema to only what phase 1 uses.

## Stack
- Next.js 15 (App Router) + TypeScript (strict) + Tailwind CSS
- MongoDB Atlas + Mongoose; Zod for validation
- Cloudinary for images/video (signed direct uploads from the browser)
- Admin auth: email + bcrypt password, JWT (jose) in httpOnly Secure SameSite=Lax cookie
- Hosting: Vercel; DB region Mumbai (ap-south-1)
- Tests: Vitest for services; Playwright later for key flows
- Package manager: pnpm

## Architecture rules
- Modular monolith. Business logic lives in `src/modules/<module>/` (`model.ts`, `service.ts`, `schemas.ts`). Route handlers and pages stay thin and call services.
- Storefront pages read data via server components calling services directly (no internal fetch to our own API).
- Admin routes live under `/api/admin/*` and `/admin/*`, guarded in `middleware.ts` AND re-checked in every admin service function.
- Every order status change goes through `orders.changeStatus()` — never update `status` directly anywhere else.
- Every admin write to price, stock or order records an `auditLogs` entry.

## Conventions (must follow)
- Money: integers in paise everywhere (₹499 = 49900). Format only at the UI edge via `lib/money.ts`.
- Phone numbers: stored in E.164 (`+919876543210`), normalised by `lib/phone.ts`.
- Dates: stored as UTC `Date`; displayed in Asia/Kolkata.
- Never trust prices from the client; always read from the DB.
- Stock changes use atomic conditional updates (`stock >= qty`) inside a Mongo transaction.
- Slugs and product codes are generated server-side and are unique.
- Validate every request body and query with Zod; return `{ error: { code, message } }` on failure.
- Mobile-first UI: the admin is used mainly from a phone. Touch targets ≥ 44px.
- No secrets in the repo; add every new env var to `.env.example`.

## Commands
- `pnpm dev` — local dev
- `pnpm test` — Vitest
- `pnpm lint` / `pnpm typecheck`
- `pnpm seed` — seed categories, settings and an owner admin (from env)

## Working style
- Work milestone by milestone from `HANDOVER.md` §10. Finish one, run lint + typecheck + tests, then stop and summarise.
- Ask before adding any new dependency not listed in `HANDOVER.md`.
- Keep the open decisions in `HANDOVER.md` §12 configurable in `settings`; never hard-code them.
