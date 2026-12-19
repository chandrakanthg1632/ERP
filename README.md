# ERP (frontend only)

An ERP user interface built with **Next.js 16 (App Router)** and **Tailwind CSS 4**.
There is no backend and no database: data lives in the browser (`localStorage`), seeded with demo data on first visit.

## Modules

| Module | What it does |
|---|---|
| Dashboard | Revenue this month, open orders, low-stock alerts, 6-month revenue chart, recent orders |
| Sales orders | Multi-line orders for customers. Stock is deducted on creation; cancelling returns it. Status flow: confirmed → shipped → delivered (or cancelled) |
| Purchase orders | Orders to suppliers. Stock is added when the order is marked **received** |
| Products | SKU, pricing, reorder level, supplier, per-product stock history |
| Inventory | Manual stock adjustments plus a log of every stock movement |
| Customers / Suppliers | Contact records with search; deletion is blocked while orders reference them |

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000. Use **Reset demo data** in the sidebar to restore the original data set.
Sign in with **user** / **user**.

## Hosting as a website

The app is a **static website**: no server, no database.

```bash
npm run build
```

This writes plain HTML, CSS and JavaScript to the `out/` folder. Upload the **contents** of `out/` to any web host
(Netlify, Vercel, GitHub Pages, Cloudflare Pages, S3, or a normal cPanel/Apache/Nginx host).

- Every form saves to the visitor's own browser (`localStorage`). Each browser/device has its own separate data;
  nothing is shared between visitors. **Settings → Data** lets a user download a backup and restore it.
- The login (`user` / `user`) is also checked in the browser. It keeps casual visitors out of the screens but is
  **not real security**.
- Record pages use query strings (e.g. `/sales-orders/view/?id=5`), so no server routing rules are needed.
- To preview the built site locally: `npx serve out` (or any static file server).


## Project layout

```
src/lib/types.ts             Data types (Party, Product, Order, StockMovement…)
src/lib/mock-data.ts         Demo data
src/lib/store.ts             In-browser store (useSyncExternalStore + localStorage)
src/lib/actions.ts           Form actions: validation (zod) + store updates
src/lib/validation.ts        zod helpers
src/components/views/        Page-level client views (dashboard, orders, products, parties)
src/components/              Shared UI: tables, forms, buttons, sidebar
src/app/                     Routes (thin wrappers that pass URL params to views)
```

## Connecting a real backend later

All reads go through `useErpData()` and all writes through the functions in `src/lib/actions.ts`.
To plug in an API, replace those functions with `fetch` calls (or Server Actions) that return the same `FormState` shape. The views and forms don't need to change.

## Settings

Currency and locale come from `NEXT_PUBLIC_CURRENCY` / `NEXT_PUBLIC_LOCALE` in `.env.local` (defaults: `USD`, `en-US`).
