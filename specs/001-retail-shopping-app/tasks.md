---

description: "Task list for Retail Shopping App (NestJS BFF + React Native)"
---

# Tasks: Retail Shopping App

**Input**: Design documents from `/specs/001-retail-shopping-app/`
**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | contracts/ ✅ | quickstart.md ✅

**Tests**: Included — Constitution Principle I (Test-Driven Design) mandates TDD.
Write each failing test before its corresponding implementation.

**Organization**: Tasks grouped by user story. All three stories are P1; implement
in order US1 → US2 → US3 (each is independently testable).

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared state dependencies)
- **[Story]**: User story this task belongs to (US1, US2, US3)
- File paths are absolute relative to repo root

## Path Conventions

```
bff/src/        NestJS BFF source
bff/test/       BFF Jest tests
app/src/        React Native app source
app/__tests__/  App Jest + RNTL tests
```

---

## Phase 1: Setup

**Purpose**: Scaffold both projects, establish TypeScript strict mode, linting, and
formatting. Nothing domain-specific yet — just a clean foundation.

- [x] T001 Scaffold NestJS project: run `npx @nestjs/cli new bff --package-manager npm --skip-git` from repo root; delete generated `.git` inside bff/
- [x] T002 [P] Scaffold Expo project: run `npx create-expo-app app --template blank-typescript` from repo root; delete generated `.git` inside app/
- [x] T003 Enable TypeScript strict mode in bff/tsconfig.json (`"strict": true`, `"noImplicitAny": true`, `"strictNullChecks": true`)
- [x] T004 [P] Enable TypeScript strict mode in app/tsconfig.json (`"strict": true`)
- [x] T005 [P] Configure ESLint + Prettier for BFF: add rules to bff/.eslintrc.js and bff/.prettierrc; add `npm run lint` script to bff/package.json
- [x] T006 [P] Configure ESLint + Prettier for app: add rules to app/.eslintrc.js and app/.prettierrc; add `npm run lint` script to app/package.json
- [x] T007 Add `@nestjs/schedule` dependency to bff/package.json and register `ScheduleModule.forRoot()` in bff/src/app.module.ts
- [x] T008 [P] Create app/.env with `EXPO_PUBLIC_BFF_URL=http://localhost:3000` and app/.env.example as the committed template
- [x] T009 Create stub SOLUTION.md at repo root with sections: How to run BFF, How to run app, How to run tests, Assumptions, Discount types (to be filled in Phase Polish)

---

## Phase 2: Foundational

**Purpose**: Domain type system, seed data, DiscountEngine, navigation skeleton, and
API client. All user story phases depend on this being complete.

**⚠️ CRITICAL**: No user story work begins until this phase is complete.

- [x] T010 Define all BFF domain interfaces in bff/src/types/domain.ts: `Product`, `ProductCategory`, `Cart`, `CartItem`, `CartStatus`, `Discount`, `DiscountType`, `DiscountRule`, `OrderSummary`, `OrderLineItem`, `AppliedDiscount`, `CheckoutFailure`, `InsufficientItem`
- [x] T011 [P] Define app-side domain interfaces in app/src/types/domain.ts: `Product`, `Cart`, `CartItem`, `OrderSummary`, `AppliedDiscount`, `CheckoutFailure`, `InsufficientItem` (subset needed by screens)
- [x] T012 Write failing tests for DiscountService in bff/test/discount.service.spec.ts: percentage rule applies when subtotal ≥ minSpend; does NOT apply below threshold; bundle-percentage applies when required products both present; buy-x-get-y applies when quantity ≥ buyQuantity; fixed-amount applies when subtotal ≥ minSpend; all qualifying discounts stack
- [x] T013 Implement `DiscountModule` + `DiscountService` in bff/src/discount/: in-memory `Map<string, Discount>`; seed 4 discounts (disc-001 Summer Sale, disc-002 Coffee & Bread Bundle, disc-003 Big Basket Reward, disc-004 3-for-2 Chocolate) from data-model.md; implement `getAll()` and `evaluate(cartItems, products)` methods; verify T012 tests pass
- [x] T014 Implement `SeedModule` + `SeedService` in bff/src/seed/seed.service.ts: `implements OnModuleInit`; populate ProductService store with 7 products from data-model.md (prod-001 through prod-007) on module init; prices in pence as per data-model
- [x] T015 Implement BFF API client in app/src/api/bffClient.ts: read `EXPO_PUBLIC_BFF_URL` from `process.env`; export typed async functions: `getProducts()`, `getProductById(id)`, `getDiscounts()`, `createCart()`, `getCart(cartId)`, `addCartItem(cartId, productId, quantity)`, `updateCartItem(cartId, productId, quantity)`, `removeCartItem(cartId, productId)`, `checkout(cartId)`; handle non-2xx responses by throwing typed errors
- [x] T016 [P] Set up React Navigation in app/: install `@react-navigation/native` and `@react-navigation/native-stack`; create `app/src/navigation/AppNavigator.tsx` with stack containing placeholder screens: `ProductListingScreen`, `ProductDetailScreen`, `CartScreen`, `CheckoutScreen`; wrap in `NavigationContainer` in app/App.tsx
- [x] T017 Wire `AppModule` in bff/src/app.module.ts: import `ScheduleModule`, `ProductModule`, `CartModule`, `CheckoutModule`, `DiscountModule`, `SeedModule`; register global pipes (`ValidationPipe`) and exception filter

**Checkpoint**: `cd bff && npm run start:dev` starts without error; `GET /discounts` returns 4 seeded discounts; Expo app launches showing placeholder screens.

---

## Phase 3: User Story 1 — Browse Product Catalogue (Priority: P1) 🎯 MVP

**Goal**: Customer can browse all seeded products, see stock availability, and view
full product details. This alone constitutes a reviewable MVP.

**Independent Test**: Start BFF, open app → ProductListingScreen shows 7 products with
name, price, and in/out-of-stock status; tapping one navigates to ProductDetailScreen
with full details.

### Tests for User Story 1 (Write FIRST — confirm FAIL before implementing)

- [x] T018 [P] [US1] Write failing tests for `ProductService` in bff/test/product.service.spec.ts: `getAll()` returns all 7 seeded products; each product has `availableStock` computed as `stockLevel - totalReserved`; `getById('prod-001')` returns correct product; `getById('nonexistent')` throws `NotFoundException`
- [x] T019 [P] [US1] Write failing snapshot/render test for `ProductListingScreen` in app/__tests__/ProductListingScreen.test.tsx: mock `bffClient.getProducts()`; assert product names, formatted prices, and "In Stock"/"Out of Stock" labels render; assert tapping a product navigates to `ProductDetailScreen`

### Implementation for User Story 1

- [x] T020 [P] [US1] Implement `ProductModule` + `ProductService` in bff/src/product/product.service.ts: in-memory `Map<string, Product>`; implement `getAll(allCarts: Cart[]): ProductView[]` (includes `availableStock` and `priceFormatted`); implement `getById(id, allCarts)`: throws `NotFoundException` if missing; expose store via `getStore()` for injection by CheckoutService; verify T018 tests pass
- [x] T021 [P] [US1] Implement `ProductController` in bff/src/product/product.controller.ts: `GET /products` → `ProductService.getAll()`; `GET /products/:id` → `ProductService.getById()`; inject `CartService` to pass active carts for `availableStock` computation; return 404 via NestJS `NotFoundException`
- [x] T022 [US1] Implement `ProductListingScreen` in app/src/screens/ProductListingScreen.tsx: call `bffClient.getProducts()` on mount via `useEffect`; show loading indicator while fetching; render FlatList of products with name, `priceFormatted`, and "In Stock" / "Out of Stock" badge; tapping navigates to `ProductDetailScreen` with `productId` param; show error message if fetch fails; verify T019 tests pass
- [x] T023 [US1] Implement `ProductDetailScreen` in app/src/screens/ProductDetailScreen.tsx: receive `productId` via route params; call `bffClient.getProductById(id)` on mount; display name, `priceFormatted`, description, category, `availableStock`; show "Add to Cart" button (navigates to CartScreen + triggers addItem via `useCart` hook — hook created in US2, stub for now); disable button if `availableStock === 0`
- [x] T024 [US1] Add `GET /discounts` endpoint to `DiscountController` in bff/src/discount/discount.controller.ts: returns `{ discounts: DiscountView[] }` with id, name, description, isActive; create `DiscountModule` registering controller and service

**Checkpoint**: Full US1 flow works end-to-end. BFF running, app shows all 7 products, tapping opens detail. `npm run test` in bff/ passes all product + discount tests.

---

## Phase 4: User Story 2 — Manage Cart (Priority: P1)

**Goal**: Customer can create a Cart, add/update/remove CartItems, see running totals
with Discount previews, and have StockReservations automatically released after 2
minutes of inactivity.

**Independent Test**: Create a Cart via `POST /carts`; add prod-001 (qty 3) via `POST /carts/:id/items`; verify `availableStock` for prod-001 drops by 3; update to qty 1; verify reservation adjusts; remove item; verify stock restored; wait/simulate 2-minute expiry and verify reservation released.

### Tests for User Story 2 (Write FIRST — confirm FAIL before implementing)

- [x] T025 [P] [US2] Write failing tests for `CartService` in bff/test/cart.service.spec.ts: `create()` returns active Cart with empty items; `addItem()` with valid stock creates CartItem and reserves stock; `addItem()` exceeding `availableStock` throws `BadRequestException`; `addItem()` to same productId replaces existing quantity; `updateItem()` adjusts reservation; `updateItem()` with quantity 0 removes CartItem; `removeItem()` removes CartItem and releases reservation; `getById()` on expired Cart throws `GoneException`; `getById()` on non-existent Cart throws `NotFoundException`; `expireInactiveCarts()` sets status to `'expired'` for Carts with `lastActiveAt` > 120s ago
- [x] T026 [P] [US2] Write failing tests for `CartExpiryService` in bff/test/cart-expiry.service.spec.ts: cron handler calls `CartService.expireInactiveCarts()` on each tick; expired Carts' StockReservations are no longer counted in `availableStock` for other Carts
- [x] T027 [P] [US2] Write failing render tests for `CartScreen` in app/__tests__/CartScreen.test.tsx: mock `bffClient.getCart()`; assert CartItems render with productName, quantity, lineTotalFormatted; assert subtotalFormatted and totalFormatted display; assert applied discount names render when present; assert "Remove" button calls `bffClient.removeCartItem()`; assert empty state message when no items

### Implementation for User Story 2

- [x] T028 [US2] Implement `CartService` in bff/src/cart/cart.service.ts: in-memory `Map<string, Cart>`; implement `create(): Cart`; `getById(cartId)`: throws `NotFoundException` / `GoneException` appropriately; `addItem(cartId, productId, quantity)`: validates `availableStock` (stockLevel minus all active carts' reservations for that product) — throws `BadRequestException` with `availableStock` if insufficient; updates `lastActiveAt`; `updateItem(cartId, productId, quantity)`: 0 quantity triggers remove; throws `NotFoundException` if CartItem missing; `removeItem(cartId, productId)`; `getActiveCarts()`: returns all carts with status `'active'`; `expireInactiveCarts()`: marks Carts with `lastActiveAt` < 120s ago as `'expired'`; inject `ProductService` for stock reads; verify T025 tests pass
- [x] T029 [US2] Implement `CartExpiryService` in bff/src/cart/cart-expiry.service.ts: `@Injectable()` with `@Cron('*/30 * * * * *')`; calls `CartService.expireInactiveCarts()` on each tick; log expired cart IDs at debug level; verify T026 tests pass
- [x] T030 [US2] Implement `CartController` in bff/src/cart/cart.controller.ts: `POST /carts` → `CartService.create()`; `GET /carts/:cartId` → cart view including Discount preview via `DiscountService.evaluate()`; `POST /carts/:cartId/items` (body: `{ productId, quantity }`) → `CartService.addItem()`; `PATCH /carts/:cartId/items/:productId` (body: `{ quantity }`) → `CartService.updateItem()`; `DELETE /carts/:cartId/items/:productId` → `CartService.removeItem()`; all mutating endpoints return updated cart view; map domain exceptions to correct HTTP status codes per contracts/cart-api.md
- [x] T031 [US2] Create `CartModule` in bff/src/cart/cart.module.ts: register `CartService`, `CartController`, `CartExpiryService`; import `ProductModule` (for stock computation) and `DiscountModule` (for Discount preview)
- [x] T032 [US2] Implement `useCart` hook in app/src/hooks/useCart.ts: state: `cartId | null`, `cart | null`, `loading`, `error`; `ensureCart()`: creates Cart via `bffClient.createCart()` if no cartId in state; `addItem(productId, quantity)`: calls `ensureCart()` then `bffClient.addCartItem()`; `updateItem(productId, quantity)`: calls `bffClient.updateCartItem()`; `removeItem(productId)`: calls `bffClient.removeCartItem()`; `refreshCart()`: calls `bffClient.getCart(cartId)`; on `GoneException` (Cart expired): clear cartId and show "cart expired" message; expose all methods and state
- [x] T033 [US2] Implement `CartScreen` in app/src/screens/CartScreen.tsx: consume `useCart` hook; render FlatList of CartItems (productName, quantity stepper, lineTotalFormatted, remove button); display subtotalFormatted, applied discounts (names + savingFormatted), totalFormatted; show "Your cart is empty" when items is []; show "Proceed to Checkout" button navigating to CheckoutScreen; show error banner on API failure; verify T027 tests pass
- [x] T034 [US2] Wire "Add to Cart" in `ProductDetailScreen`: import `useCart` hook; call `useCart().addItem(productId, quantity)` on button press; show loading state during API call; show "Added to Cart" confirmation; navigate to CartScreen; handle `INSUFFICIENT_STOCK` error with user-readable message showing available quantity

**Checkpoint**: Full US2 flow works end-to-end. Customer can add/update/remove items; Cart shows live discount preview; BFF expires old Carts every 30s. All BFF + app cart tests pass.

---

## Phase 5: User Story 3 — Checkout (Priority: P1)

**Goal**: Customer initiates Checkout from CartScreen; success shows OrderSummary with
itemised totals and applied Discounts; failure shows item-level stock reason with a
"Start New Cart" action.

**Independent Test**: (a) Build a Cart with prod-002 (qty 1, £2.50) + prod-005 (qty 1, £7.50) = £10.00 subtotal; trigger Checkout; verify disc-002 (Coffee & Bread Bundle, 15%) is applied (saving £1.50) and total = £8.50; (b) Manually deplete stock for prod-001 to 0 in a test, add it to a Cart at qty 1, attempt Checkout; verify 422 with `insufficientItems` listing prod-001 with `availableQuantity: 0`.

### Tests for User Story 3 (Write FIRST — confirm FAIL before implementing)

- [x] T035 [P] [US3] Write failing tests for `CheckoutService` in bff/test/checkout.service.spec.ts: `checkout()` with all items in stock → decrements StockLevels, sets Cart to `'checked-out'`, returns `OrderSummary` with correct subtotal/total/appliedDiscounts; `checkout()` with one item exceeding stock → returns `CheckoutFailure` with `insufficientItems`, sets Cart to `'checked-out'`, does NOT decrement stock; `checkout()` on empty Cart → throws `BadRequestException`; `checkout()` on non-active Cart → throws `ConflictException`; Summer Sale (10%, minSpend £20) applied when subtotal ≥ 2000 pence; Big Basket Reward (£5 off, minSpend £35) applied when subtotal ≥ 3500 pence; both stack when both thresholds met; 3-for-2 Chocolate applied when quantity ≥ 2
- [x] T036 [P] [US3] Write failing render tests for `CheckoutScreen` in app/__tests__/CheckoutScreen.test.tsx: mock `bffClient.checkout()`; success path: renders OrderSummary with itemised products, appliedDiscounts, totalFormatted, and "Shopping Complete" message; failure path: renders each InsufficientItem with productName, requestedQuantity, availableQuantity, and "Start New Cart" button; CART_NOT_ACTIVE error: renders expired message with "Start New Cart" button

### Implementation for User Story 3

- [x] T037 [US3] Implement `CheckoutService` in bff/src/checkout/checkout.service.ts: `checkout(cartId)`: (1) load Cart, throw `NotFoundException` if missing, `ConflictException` if not active, `BadRequestException` if empty; (2) for each CartItem compute `availableForThisCart = stockLevel - otherCartsReservations`; (3) if any CartItem fails: collect all `InsufficientItem`s, set Cart to `'checked-out'`, return `CheckoutFailure`; (4) call `DiscountService.evaluate(cartItems, products)` for discount computation; (5) decrement each Product's `stockLevel`; (6) set Cart to `'checked-out'`; (7) build and return `OrderSummary` with UUID orderId, itemised lines, appliedDiscounts, subtotalPence, totalPence, checkedOutAt; inject `CartService`, `ProductService`, `DiscountService`; verify T035 tests pass
- [x] T038 [US3] Implement `CheckoutController` in bff/src/checkout/checkout.controller.ts: `POST /carts/:cartId/checkout`; call `CheckoutService.checkout(cartId)`; return `{ result: 'SUCCESS', order: OrderSummary }` with 200; return `{ result: 'FAILURE', reason: 'INSUFFICIENT_STOCK', insufficientItems }` with 422; map NestJS exceptions to status codes per contracts/checkout-api.md
- [x] T039 [US3] Create `CheckoutModule` in bff/src/checkout/checkout.module.ts: register `CheckoutService` and `CheckoutController`; import `CartModule`, `ProductModule`, `DiscountModule`
- [x] T040 [US3] Implement `CheckoutScreen` in app/src/screens/CheckoutScreen.tsx: consume `useCart` hook; show "Confirm Checkout" button with cart total preview; call `useCart().checkout()` (add `checkout()` to hook: calls `bffClient.checkout(cartId)`, clears cartId on success); success state: render `OrderSummary` — list each `OrderLineItem` (productName, qty, lineTotalFormatted), list each `AppliedDiscount` (name, savingFormatted), totalFormatted, "Thank you for your order!" message, "Continue Shopping" button that navigates back to ProductListingScreen and resets Cart; failure state (INSUFFICIENT_STOCK): render each InsufficientItem (productName, "you requested X, only Y available"), "Start New Cart" button that clears cartId and navigates to ProductListingScreen; expired Cart state: render "Your cart expired" with "Start New Cart" button; verify T036 tests pass
- [x] T041 [US3] Add `checkout(cartId)` to `useCart` hook in app/src/hooks/useCart.ts: call `bffClient.checkout(cartId)`; on success: set cart to null, cartId to null, return OrderSummary; on failure: parse CheckoutFailure and return it; on 409 CART_NOT_ACTIVE: clear state and propagate error; handle all error types with typed returns

**Checkpoint**: Full end-to-end flow works. Customer browses → adds to cart → checks out → sees OrderSummary with correct totals and discounts. Failure path shows item-level error. All 5 BFF service test suites + 3 app screen test suites pass.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final quality gate — SOLUTION.md, global error handling, lint clean,
full test suite green.

- [x] T042 [P] Add global NestJS exception filter in bff/src/filters/http-exception.filter.ts: catch all `HttpException`s and format as `{ statusCode, error, message }`; register in bff/src/main.ts with `app.useGlobalFilters()`
- [x] T043 [P] Add global error boundary / error banner component in app/src/components/ErrorBanner.tsx: shown by screens on API failure; displays human-readable message; dismiss action; no raw error objects exposed to user
- [x] T044 Complete SOLUTION.md at repo root: fill in all sections using content from specs/001-retail-shopping-app/quickstart.md (BFF run steps, app run steps, test commands, discount types, persistence approach, assumptions)
- [ ] T045 Run `npm run lint` in bff/ and fix all ESLint/Prettier violations
- [ ] T046 [P] Run `npm run lint` in app/ and fix all ESLint/Prettier violations
- [x] T047 Run `npm run test` in bff/ — all tests MUST pass with zero failures; fix any regressions
- [x] T048 [P] Run `npm run test` in app/ — all tests MUST pass with zero failures; fix any regressions
- [ ] T049 Perform reviewer walkthrough: clone repo to a temp directory; follow SOLUTION.md from scratch; verify BFF starts; verify app launches; verify all 7 products display; add items, checkout, confirm OrderSummary correct; confirm `npm run test` passes in both projects

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately; T001 and T002 can run in parallel
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Foundational; specifically: ProductService needs SeedService (T014), AppNavigator (T016)
- **US2 (Phase 4)**: Depends on Foundational; CartService needs ProductService (T020) for stock computation; useCart hook needs bffClient (T015)
- **US3 (Phase 5)**: Depends on US2 completion (needs CartService) and DiscountService (T013)
- **Polish (Phase 6)**: Depends on all user stories complete

### User Story Dependencies

- **US1**: Standalone after Foundational — no dependency on US2 or US3
- **US2**: Standalone after Foundational — requires ProductService (from US1 implementation, T020) for stock reads; implement after US1
- **US3**: Depends on CartService (US2, T028) and DiscountService (Foundational, T013)

### Within Each User Story

1. Write failing tests → confirm they fail → implement → confirm tests pass
2. BFF service before BFF controller
3. BFF controller before app screen (screen depends on working API)
4. Core implementation before error handling within a task

### Parallel Opportunities

- T001 ∥ T002 (bff scaffold ∥ app scaffold)
- T003 ∥ T004 ∥ T005 ∥ T006 ∥ T007 ∥ T008 (all Phase 1 config tasks)
- T010 ∥ T011 (BFF types ∥ app types)
- T015 ∥ T016 (bffClient ∥ AppNavigator)
- T018 ∥ T019 (BFF product tests ∥ app ProductListingScreen test)
- T020 ∥ T021 (ProductService ∥ ProductController — service must finish first)
- T025 ∥ T026 ∥ T027 (all US2 test writing)
- T035 ∥ T036 (both US3 test writing)
- T042 ∥ T043 (BFF exception filter ∥ app error banner)
- T045 ∥ T046 (BFF lint ∥ app lint)
- T047 ∥ T048 (BFF tests ∥ app tests)

---

## Parallel Example: User Story 2 Setup

```bash
# Launch all US2 test writing together:
Task: "Write failing CartService tests in bff/test/cart.service.spec.ts"
Task: "Write failing CartExpiryService tests in bff/test/cart-expiry.service.spec.ts"
Task: "Write failing CartScreen render tests in app/__tests__/CartScreen.test.tsx"

# Once all failing tests exist, implement in order:
Task: "Implement CartService (depends on ProductService being complete)"
Task: "Implement CartExpiryService (depends on CartService)"
Task: "Implement CartController (depends on CartService + DiscountService)"
Task: "Implement CartScreen (depends on CartController being callable)"
```

---

## Implementation Strategy

### MVP First (US1 Only — Phases 1, 2, 3)

1. Complete Phase 1: Setup (both projects scaffold and compile)
2. Complete Phase 2: Foundational (types, seed, discount engine, navigation, API client)
3. Complete Phase 3: User Story 1 (product listing + detail)
4. **STOP AND VALIDATE**: Reviewer can browse 7 products with stock status and see full details
5. This is a submittable minimum — add US2 and US3 to reach full exercise requirements

### Incremental Delivery

1. Setup + Foundational → Both apps start
2. + US1 → Browse products (MVP)
3. + US2 → Build and manage a Cart with reservation lifecycle
4. + US3 → Complete purchase with discount application
5. + Polish → Submission-ready

### TDD Cycle Per Phase

For each user story phase:
1. Write ALL failing tests for that phase first (marked [P] — can run simultaneously)
2. Confirm every new test fails (red)
3. Implement services, then controllers/screens
4. Confirm all tests pass (green)
5. Refactor if needed; tests must remain green

---

## Notes

- [P] tasks = different files, no state dependencies; safe to run in parallel
- [Story] label maps each task to its user story for traceability
- Every test task MUST be written and confirmed failing before its implementation task
- Prices throughout are in **pence** (integer arithmetic only — no floating-point)
- `availableStock` is always computed at read-time from live Cart state — never cached
- CartItem `unitPrice` is snapshotted at add-time from `Product.price`
- StockReservations are derived from active Cart items — no separate reservation store
- Commit after each task or logical group; keep commits atomic and descriptive
