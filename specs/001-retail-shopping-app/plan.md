# Implementation Plan: Retail Shopping App

**Branch**: `001-retail-shopping-app` | **Date**: 2026-03-08 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-retail-shopping-app/spec.md`

## Summary

Build a full-stack retail shopping experience consisting of a NestJS Backend for Frontend
(BFF) API and a React Native (Expo) mobile client. The domain is a retail cart system with
a seeded ProductCatalogue, a DiscountEngine, Cart management with StockReservation
lifecycle, and a Checkout flow. All data is held in memory; no database or authentication
is required. Both apps live in a single repository.

## Technical Context

**Language/Version**: TypeScript 5.3 (strict mode) — both BFF and mobile app
**Primary Dependencies**:
- BFF: NestJS 10, `@nestjs/schedule` 4 (cart expiry cron), Jest 29
- App: Expo SDK 52, React Native 0.76, React Navigation 6, Jest 29,
  React Native Testing Library 12
**Storage**: In-memory only — TypeScript `Map<string, T>` singletons in NestJS services
**Testing**: Jest (BFF unit + controller tests), Jest + RNTL (app screen tests)
**Target Platform**: Local — BFF on Node.js; app via Expo Go / iOS Simulator / Android Emulator
**Project Type**: Mobile app + BFF API (two separate apps, single repository)
**Performance Goals**: Local exercise — no explicit latency targets; single-user only
**Constraints**: In-memory only; no auth; no cloud; 4-hour time budget
**Scale/Scope**: Single Customer session; 7 seeded products; 4 seeded discounts

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked post-design — all gates pass.*

| Principle | Check | Notes |
|-----------|-------|-------|
| **I. Test-Driven Design** | ✅ PASS | All service methods and screens written test-first. Required coverage: checkout success/fail, stock reservation release, discount application, cart operations. `npm run test` runs full suite. |
| **II. Ubiquitous Language** | ✅ PASS | Canonical glossary applied: NestJS modules named `CartModule`, `CheckoutModule`, `ProductModule`, `DiscountModule`; RN screens named `ProductListingScreen`, `ProductDetailScreen`, `CartScreen`, `CheckoutScreen`; test blocks use domain terms verbatim. |
| **III. BFF-First API Design** | ✅ PASS | 9 endpoints defined in contracts/ before implementation, each mapping to a Customer journey step. No generic CRUD. Contracts in `contracts/cart-api.md`, `contracts/product-api.md`, `contracts/checkout-api.md`. |
| **IV. Domain Invariant Enforcement** | ✅ PASS | All 5 invariants enforced in `CheckoutService` and `CartService`; controllers are thin HTTP adapters only. |
| **V. Scope Discipline** | ✅ PASS | In-memory store, no auth, no deployment infra, hardcoded seed data only, Expo managed workflow minimises setup overhead. |

**Complexity Tracking**: No violations requiring justification.

## Project Structure

### Documentation (this feature)

```text
specs/001-retail-shopping-app/
├── plan.md              # This file
├── research.md          # Architecture decisions (10 decisions)
├── data-model.md        # Entity definitions and seed data
├── quickstart.md        # Run instructions → source for SOLUTION.md
├── contracts/
│   ├── product-api.md   # GET /products, GET /products/:id, GET /discounts
│   ├── cart-api.md      # POST /carts, GET/POST/PATCH/DELETE /carts/:id/items
│   └── checkout-api.md  # POST /carts/:id/checkout
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
bff/                                  # NestJS Backend for Frontend
├── src/
│   ├── main.ts                       # Bootstrap (port 3000)
│   ├── app.module.ts                 # Root module
│   ├── product/
│   │   ├── product.module.ts
│   │   ├── product.controller.ts     # GET /products, GET /products/:id
│   │   ├── product.service.ts        # ProductCatalogue in-memory store
│   │   └── product.types.ts          # Product, ProductCategory interfaces
│   ├── cart/
│   │   ├── cart.module.ts
│   │   ├── cart.controller.ts        # POST /carts, GET/POST/PATCH/DELETE /carts/:id/...
│   │   ├── cart.service.ts           # Cart CRUD, StockReservation logic, lastActiveAt
│   │   ├── cart-expiry.service.ts    # @Cron every 30s — releases expired cart reservations
│   │   └── cart.types.ts             # Cart, CartItem, CartStatus interfaces
│   ├── checkout/
│   │   ├── checkout.module.ts
│   │   ├── checkout.controller.ts    # POST /carts/:id/checkout
│   │   ├── checkout.service.ts       # Stock gate, discount application, stock decrement
│   │   └── checkout.types.ts         # OrderSummary, CheckoutFailure, AppliedDiscount
│   ├── discount/
│   │   ├── discount.module.ts
│   │   ├── discount.service.ts       # DiscountCatalogue + DiscountEngine evaluation
│   │   └── discount.types.ts         # Discount, DiscountRule, DiscountType interfaces
│   └── seed/
│       └── seed.service.ts           # OnModuleInit — seeds products and discounts
├── test/
│   ├── product.service.spec.ts
│   ├── cart.service.spec.ts          # Core: reservation logic, expiry, mutations
│   ├── cart-expiry.service.spec.ts   # Cron expiry with mocked timers
│   ├── checkout.service.spec.ts      # Core: stock gate, discount application, invariants
│   └── discount.service.spec.ts      # DiscountEngine evaluation per type
├── tsconfig.json                     # strict: true
├── package.json                      # npm run test / start:dev / build
└── nest-cli.json

app/                                  # React Native — Expo managed workflow
├── src/
│   ├── api/
│   │   └── bffClient.ts             # Axios/fetch wrapper; reads EXPO_PUBLIC_BFF_URL
│   ├── screens/
│   │   ├── ProductListingScreen.tsx  # Browse catalogue; shows name, price, inStock
│   │   ├── ProductDetailScreen.tsx   # Full product view; Add to Cart button
│   │   ├── CartScreen.tsx            # CartItems, quantities, totals, discounts preview
│   │   └── CheckoutScreen.tsx        # Trigger checkout; show OrderSummary or failure
│   ├── hooks/
│   │   └── useCart.ts               # cartId state, addItem, updateItem, removeItem, checkout
│   ├── navigation/
│   │   └── AppNavigator.tsx         # Stack: ProductListing → ProductDetail → Cart → Checkout
│   └── types/
│       └── domain.ts                # Product, Cart, CartItem, OrderSummary TS interfaces
├── __tests__/
│   ├── ProductListingScreen.test.tsx
│   ├── CartScreen.test.tsx
│   └── CheckoutScreen.test.tsx
├── .env                             # EXPO_PUBLIC_BFF_URL=http://localhost:3000
├── app.json
├── tsconfig.json
└── package.json                     # npm run test / start

SOLUTION.md                          # Run instructions (based on quickstart.md)
```

**Structure Decision**: Option 3 (Mobile + API) with `bff/` and `app/` as sibling
directories. Both are independently runnable with their own `package.json`. No monorepo
tooling (Nx, Turborepo) per Constitution V.
