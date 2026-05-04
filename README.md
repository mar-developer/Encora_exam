# Simple Order Submission

A small full-stack demo: a Node.js + TypeScript backend exposes `POST /orders`, and a React + TypeScript + shadcn/ui frontend lets a user submit an order and see the result.

---

## Quick start

```bash
# First time — installs root + backend + frontend deps
npm run install:all

# Boots backend (:4000) and frontend (:5173) together with colour-prefixed logs
npm run dev
```

Open http://localhost:5173. Vite proxies `/orders` to `http://localhost:4000`, so the frontend works without configuring CORS in dev.

> The root `package.json` uses [`concurrently`](https://www.npmjs.com/package/concurrently) so a single `npm run dev` runs both services. `--kill-others-on-fail` makes the whole thing exit cleanly if either side crashes (useful when a port is already in use).

### Run tests

```bash
npm test                    # runs both packages — 13 backend + 6 frontend
# or, individually:
npm --prefix backend test
npm --prefix frontend test
```

### Manual smoke test

```bash
# CONFIRMED
curl -sX POST http://localhost:4000/orders \
  -H "content-type: application/json" \
  -d '{"items":[{"id":"item_1","quantity":2}],"customer":{"name":"Jane","email":"j@x.com"}}'

# REJECTED (7x Espresso Machine = 3150 pesos > 3000 threshold)
curl -sX POST http://localhost:4000/orders \
  -H "content-type: application/json" \
  -d '{"items":[{"id":"item_3","quantity":7}],"customer":{"name":"Jane","email":"j@x.com"}}'
```

---

## Project structure

```
Encora_exam/
├── backend/
│   ├── src/
│   │   ├── index.ts           # bootstrap (.listen)
│   │   ├── app.ts             # Express factory — testable, no listen
│   │   ├── routes/orders.ts   # POST /orders handler
│   │   ├── services/orderService.ts   # processOrder() — pure business logic
│   │   ├── schemas/order.ts   # zod schemas + inferred types
│   │   ├── data/catalog.ts    # mock item prices (in pesos)
│   │   ├── store/orderStore.ts # in-memory Map<orderId, StoredOrder>
│   │   └── lib/orderId.ts     # `ord_<nanoid>` generator
│   └── tests/
│       ├── orderService.test.ts          # unit tests
│       └── orders.integration.test.ts    # supertest HTTP tests
└── frontend/
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── index.css                # tailwind + shadcn tokens
        ├── components/
        │   ├── OrderForm.tsx        # main form (RHF + zod)
        │   ├── ItemsField.tsx       # add/remove rows for items
        │   ├── OrderResult.tsx      # success / rejection display
        │   └── ui/                  # shadcn primitives (Button, Input, Card, …)
        ├── lib/
        │   ├── api.ts               # submitOrder() — fetch wrapper
        │   ├── catalog.ts           # frontend mirror of the catalog
        │   └── utils.ts             # cn(), formatPesos()
        ├── schemas/order.ts         # zod form schema + response types
        └── __tests__/
            ├── OrderForm.test.tsx   # RTL smoke test
            └── setup.ts             # jest-dom + jsdom polyfills
```

---

## How it works

### Backend (`POST /orders`)

1. **Validate** the request body with a zod schema — non-empty `items`, positive integer quantities, non-empty customer name, valid email. On failure → `400 VALIDATION_ERROR` with field-level `issues`.
2. **Resolve items** against the hard-coded catalog. Unknown id → `400 UNKNOWN_ITEM`.
3. **Calculate the total in integer pesos** (no floats — money math is rounding-prone).
4. **Threshold check**: `total > MAX_TOTAL_PESOS` (defaults to 3000 ≈ ₱3,000, configurable via `.env` `MAX_THRESHOLD_PESO`) → `REJECTED` with `reason: "ORDER_TOTAL_TOO_HIGH"`.
5. **Persist** the result in an in-memory `Map<orderId, StoredOrder>` keyed by `ord_<10-char-nanoid>`.
6. **Respond** with the spec shape:
   - Confirmed: `{ orderId, status: "CONFIRMED", total }`
   - Rejected: `{ orderId, status: "REJECTED", reason, total }`

The mock catalog has four items at varied prices so both branches are easy to demo:

| id      | name              | price      |
| ------- | ----------------- | ----------:|
| item_1  | Coffee Beans 250g |         15 |
| item_2  | Ceramic Mug       |         22 |
| item_3  | Espresso Machine  |        450 |
| item_4  | Milk Frother      |         80 |

### Frontend

- **React Hook Form + zod** for form state and validation. The schema mirrors the backend so users see the same rules without a server round-trip.
- **shadcn/ui** primitives (`Card`, `Button`, `Input`, `Label`, `Select`, `Alert`, `Separator`) live in `src/components/ui/`. No runtime dependency on a UI library — the components are part of our own source.
- **`useFieldArray`** handles the dynamic items list.
- **Live total preview** computed from the catalog mirror so the user can see when an order will trip the threshold before submitting.
- **States**:
  - Loading → submit button disabled with a guaranteed 2-second spinner
  - Success → green `Alert` with the order id and formatted total
  - Rejected → red `Alert` with humanised reason copy
  - Network/server error → inline `Alert` above the submit button

---

## Key design decisions and tradeoffs

- **Money in integer pesos.** Using integers throughout sidesteps floating-point bugs (`0.1 + 0.2 !== 0.3`) without bringing in a decimal library.
- **Zod over hand-written validation.** Schema-first validation gives runtime checks and TypeScript types from a single source. Field-level `issues` are returned to the client so it could render per-field errors (we currently render a flat list, but the data shape is there).
- **In-memory `Map` store with a `reset()` hook.** Module-singleton state survives across tests in the same vitest worker, so we expose `orderStore.reset()` and call it from `beforeEach`. In production this would be Postgres or Redis; the store interface is small enough that swapping it is a one-file change.
- **shadcn/ui** shadcn copies primitives into your repo so there's no library version to manage and you can edit any component. For a small app this is faster to demo and easier to read than a heavier UI kit.
- **Catalog is mirrored on both sides.** The spec says no extra endpoints. So the frontend hard-codes the same catalog (id → name, price) to render names and a live total. If a user submits an unknown id anyway (e.g. via DevTools), the backend rejects it with `UNKNOWN_ITEM`.
- **Dynamic Threshold = ₱3,000.** Configurable via a backend `.env` file (`MAX_THRESHOLD_PESO`). Picked so that normal orders confirm, but large orders (e.g., 7× Espresso Machine) reject (cheap demo of `REJECTED`). The currency format is updated to Philippine Peso (PHP).
- **One Express endpoint, no error middleware.** Keeping the surface area tiny matches the spec; a global error handler would be the first thing to add as the API grows.

### Testing

- **Backend**
  - `orderService.test.ts` — pricing math, threshold, persistence, unknown items.
  - `orders.integration.test.ts` — supertest hits the Express app for happy path, validation `400`s, REJECTED branch, and the `UNKNOWN_ITEM` error.
- **Frontend**
  - `OrderForm.test.tsx` — invalid email blocks submission; valid submit calls the mocked `submitOrder` and renders the confirmation. Backend tests carry the bulk of the coverage; this is a wiring smoke test.
- **jsdom polyfills** for Radix UI's pointer-event APIs (`hasPointerCapture`, `setPointerCapture`, `scrollIntoView`) live in `frontend/src/__tests__/setup.ts`. Without these, Radix `Select` throws inside jsdom.

---

## What I would improve with more time

- **Shared types package.** A `@order/shared` workspace exporting the zod schemas would eliminate the duplicated `OrderResponse` types and keep the FE/BE definitions provably in sync.
- **Server-pushed catalog.** Replace the FE catalog mirror with a `GET /items` call (deferred per spec). That removes the duplication entirely.
- **Idempotency keys** on `POST /orders` so retries don't double-charge — this is critical the moment a real payment processor is involved.
- **Structured logging + request IDs.** Currently we log via `console.log`. Pino (or similar) with a request-scoped child logger would make production debugging tractable.
- **Better error taxonomy.** Today the API has `VALIDATION_ERROR`, `UNKNOWN_ITEM`, and `INTERNAL_ERROR`. A small, documented enum (e.g. `INVALID_QUANTITY`, `EMPTY_ITEMS`, `INVALID_EMAIL`) would let the frontend render targeted copy.
- **More frontend tests.** RTL coverage for the rejection state, server errors, dynamic add/remove of item rows, and accessibility (focus management, aria-invalid).
- **Form polish.** Inline confirmation toast (shadcn `Sonner`), persistent recent orders list, optimistic UI for the order id once it's known.

## How I would extend this system in the future

- **Persistence + auditing.** Postgres (Drizzle or Prisma) for orders + line items, with `createdAt`/`updatedAt` and an immutable `order_events` table for status transitions. Out-of-the-box, that turns the in-memory `Map` into a queryable history.
- **Payment processor integration.** Stripe `PaymentIntent` flow — the order is created in `PENDING`, then transitions to `CONFIRMED`/`FAILED` via a webhook. The threshold check becomes one of several pre-payment risk rules.
- **Inventory + concurrency.** Decrement stock atomically per item before confirming. Reject with `OUT_OF_STOCK` when not enough on hand. This is where row-level locks or a queue start to matter.
- **Per-user history.** Add Auth0/Clerk; scope orders to the authenticated user; expose `GET /orders` and `GET /orders/:id`.
- **Rate limiting + abuse prevention.** Express middleware (e.g. `express-rate-limit`) keyed on IP + user, with a Redis backend so it works across instances.
- **CI.** GitHub Actions matrix running `npm ci && npm test` for both packages, plus `tsc --noEmit` and a Vite build, on every PR.
