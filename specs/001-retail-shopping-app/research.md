# Research: Retail Shopping App

**Branch**: `001-retail-shopping-app` | **Date**: 2026-03-08
**Spec**: [spec.md](./spec.md)

## Architecture Decisions

### Decision 1: Monorepo structure

**Decision**: Single repository with two top-level directories — `bff/` (NestJS) and `app/`
(React Native/Expo).

**Rationale**: The exercise explicitly requires a single submitted repository containing both
apps. Keeping them as sibling directories is the simplest layout that satisfies this while
making both independently runnable. A `packages/` monorepo setup (Nx, Turborepo) is
deliberately rejected per Constitution V (Scope Discipline) — it adds tooling overhead with
no exercise benefit.

**Alternatives considered**:
- Nx workspace — rejected: significant setup overhead, no benefit for two apps in a
  4-hour exercise.
- Single directory (all code flat) — rejected: ambiguous project boundaries, harder for
  reviewer to navigate.

---

### Decision 2: React Native setup — Expo (Managed Workflow)

**Decision**: Use Expo CLI with managed workflow (`npx create-expo-app`).

**Rationale**: Expo eliminates native toolchain setup (Xcode, Android SDK) for the reviewer.
The reviewer acceptance criteria require only launching the app locally — Expo Go or
`npx expo start` satisfies this in seconds. The exercise does not require device-specific
APIs (camera, Bluetooth, etc.) that would necessitate bare workflow.

**Alternatives considered**:
- React Native CLI (bare) — rejected: requires full native toolchain, increases reviewer
  setup friction.
- Expo with EAS Build — rejected: cloud infrastructure, violates Constitution V.

---

### Decision 3: In-memory store implementation

**Decision**: NestJS `@Injectable()` singleton services act as the in-memory store.
TypeScript `Map<string, T>` is used for O(1) lookups. No repository pattern; services
own and mutate state directly.

**Rationale**: Constitution V prohibits ORMs, databases, and external services. A plain
singleton service with a `Map` is the minimum viable implementation. The repository pattern
is explicitly rejected per Complexity Tracking — it adds abstraction without benefit when
the backing store is a `Map`.

**Alternatives considered**:
- Repository pattern — rejected: unnecessary abstraction over a plain Map.
- Module-level variable (outside class) — rejected: not compatible with NestJS DI and
  harder to test.

---

### Decision 4: CartInactivity timer mechanism

**Decision**: Use `@nestjs/schedule` with a `@Cron('*/30 * * * * *')` (every 30 seconds)
on a `CartExpiryService`. On each tick, any Cart whose `lastActiveAt` is more than 2 minutes
ago is expired and its StockReservations are released.

**Rationale**: NestJS Schedule is a first-class, well-tested module. A 30-second cron
provides worst-case 2.5-minute expiry (acceptable for an exercise). Per-cart `setTimeout`
was considered but creates a proliferation of timers and is harder to test deterministically.

**Alternatives considered**:
- Per-cart `setTimeout` (reset on each mutation) — rejected: proliferates timers, complex
  cleanup, harder to unit-test.
- `setInterval` in a plain service constructor — rejected: not integrated with NestJS
  lifecycle, harder to mock in tests.

---

### Decision 5: Stock reservation model

**Decision**: `product.stockLevel` is the **committed** stock total (decremented only on
successful Checkout). A separate in-memory `reservations: Map<cartId, Map<productId, qty>>`
tracks active holds.

**Available stock** for a product:
```
availableStock(productId) = product.stockLevel - totalReserved(productId)
```
where `totalReserved` sums quantities across all active Carts.

**On Checkout (per CartItem)**:
```
canCheckout(cartId, productId, qty) =
  product.stockLevel
  - sum(reservations excluding cartId for productId)
  >= qty
```

This correctly handles the case where another Cart's expired reservation freed stock
between add-to-cart and checkout.

**Alternatives considered**:
- Decrement `stockLevel` on reservation, restore on release — rejected: conflates two
  concepts (committed vs. reserved), makes StockLevel display confusing.

---

### Decision 6: Discount types (seed data)

**Decision**: Seed four discount types that cover distinct promotional mechanics:

| ID | Name | Type | Rule |
|----|------|------|------|
| D001 | Summer Sale | `percentage` | 10% off when subtotal ≥ £20.00 |
| D002 | Coffee & Bread Bundle | `bundle-percentage` | 15% off if Cart contains both coffee and bread |
| D003 | Big Basket Reward | `fixed-amount` | £5.00 off when subtotal ≥ £35.00 |
| D004 | 3-for-2 Chocolate | `buy-x-get-y` | Buy 2 chocolate bars, get a 3rd free (saving = 1 × unitPrice) |

These demonstrate: spend-based %, category bundle, spend-based fixed, and quantity
mechanics. Multiple discounts CAN stack (all qualifying discounts are applied).

**Rationale**: Four types provides variety for the reviewer walkthrough without over-engineering
the DiscountEngine. Stacking is simpler to implement correctly than "best discount wins"
and is documented in `SOLUTION.md`.

---

### Decision 7: Shared domain types

**Decision**: Duplicate minimal domain types between `bff/src/types/domain.ts` and
`app/src/types/domain.ts`. No shared package.

**Rationale**: Setting up a shared npm package within a monorepo requires symlinks or
workspace configuration — build overhead not justified in a 4-hour exercise. The type
surface shared between BFF and app (request/response DTOs) is small enough to keep
in sync manually. Differences between BFF internal types and API response shapes are
expected.

**Alternatives considered**:
- Shared `packages/types` npm workspace — rejected: monorepo tooling overhead.
- Code generation from OpenAPI schema — rejected: adds tooling, not required by exercise.

---

### Decision 8: Navigation (React Native)

**Decision**: React Navigation v6 (`@react-navigation/native` + `@react-navigation/native-stack`).
Stack navigator with four screens: ProductListingScreen → ProductDetailScreen → CartScreen →
CheckoutScreen. A persistent Cart icon/badge in the header navigates to CartScreen from
any screen.

**Rationale**: React Navigation is the de-facto standard for React Native navigation.
Stack navigation matches the linear shopping journey. Tab navigation rejected — the journey
is linear (browse → detail → cart → checkout), not parallel.

---

### Decision 9: State management (React Native)

**Decision**: React `useState` + `useEffect` with a lightweight custom `useCart` hook that
wraps BFF API calls. No Redux, Zustand, or MobX.

**Rationale**: The app has one shared piece of state (the current cartId and its contents).
This maps naturally to a custom hook with local state. Global state managers add
configuration overhead not justified by a single shared entity.

---

### Decision 10: Testing strategy

**Decision**:
- **BFF**: Jest unit tests for all service methods (CartService, CheckoutService,
  DiscountEngine). No e2e tests (setup complexity, 4-hour constraint). Controller tests
  via NestJS `@nestjs/testing` supertest where service integration is non-trivial.
- **App**: Jest + React Native Testing Library for screen-level integration tests.
  Key paths tested: product list renders, add-to-cart calls correct API, checkout result
  displayed correctly.

**Test-first order** (Constitution I): For each BFF service method and each RN screen,
write the failing test first, then implement.

---

## Technology Versions (pinned for exercise)

| Package | Version | Notes |
|---------|---------|-------|
| NestJS | ^10.0 | LTS |
| TypeScript | ^5.3 | strict mode |
| `@nestjs/schedule` | ^4.0 | cron for cart expiry |
| Expo SDK | ^52 | managed workflow |
| React Native | 0.76.x | bundled with Expo 52 |
| React Navigation | ^6.x | stack navigator |
| Jest | ^29 | both projects |
| React Native Testing Library | ^12 | app tests |

---

## Resolved Clarifications

All NEEDS CLARIFICATION items from spec.md were resolved by assumption (none remained
in the spec). Discount timer and stock reservation model confirmed above. No open items.
