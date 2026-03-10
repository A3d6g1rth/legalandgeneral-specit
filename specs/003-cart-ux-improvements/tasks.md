# Tasks: Cart UX Improvements

**Input**: Design documents from `/specs/003-cart-ux-improvements/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/api.md ✅, quickstart.md ✅

**TDD**: Constitution Principle I (NON-NEGOTIABLE). Failing tests MUST be written and confirmed failing before each implementation task.

**Organization**: Tasks are grouped by user story. US1 and US2 are both P1 and can be worked in parallel after Phase 2; US3 (P2) follows after US1/US2 are complete.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no cross-task dependencies)
- **[Story]**: US1/US2/US3 maps to spec.md user stories
- Exact file paths are included in every description

---

## Phase 1: Setup

**Purpose**: No new project initialization needed — this is an incremental change to an existing codebase. Phase 1 is intentionally minimal.

- [x] T001 Confirm `npm test` passes clean in both `bff/` and `app/` before making any changes (baseline check)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared type definitions and NestJS module wiring that ALL three user stories depend on. MUST complete before any US phase begins.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T002 Add `PromotionSummary` interface and `applicablePromotions: PromotionSummary[]` field to `ProductView` in `bff/src/types/domain.ts`
- [x] T003 Add `PromotionSummary` interface and `applicablePromotions: PromotionSummary[]` field to `Product` in `app/src/types/domain.ts`
- [x] T004 Export `DiscountService` from `bff/src/discount/discount.module.ts` (add to `exports` array)
- [x] T005 Import `DiscountModule` in `bff/src/product/product.module.ts` (add to `imports` array so ProductService can inject DiscountService)

**Checkpoint**: Types updated, NestJS module wiring complete, BFF compiles with `npx tsc --noEmit` — user story implementation can now begin.

---

## Phase 3: User Story 1 — Select Multiple Quantities Before Adding to Cart (Priority: P1) 🎯 MVP

**Goal**: Replace the hardcoded `quantity=1` in `ProductDetailScreen` with a live quantity stepper (+/− buttons) that lets Customers choose 1–availableStock units before tapping "Add to Cart".

**Independent Test** (quickstart.md Scenario 1): Navigate to "Dark Chocolate Bar 100g", tap "+" twice (quantity → 3), tap "Add to Cart", navigate to Cart, confirm quantity=3 and line total=£6.00.

### Tests for User Story 1

> **Write these tests FIRST and confirm they FAIL before implementing T008.**

- [x] T006 [US1] Write failing tests for quantity stepper in `app/__tests__/ProductDetailScreen.test.tsx`: (a) stepper renders with default quantity 1; (b) "+" increments quantity; (c) "−" decrements quantity but stops at 1; (d) both buttons and "Add to Cart" are disabled when `inStock=false`; (e) tapping "Add to Cart" calls `addItem` with `selectedQuantity` (not hardcoded 1)

### Implementation for User Story 1

- [x] T007 [US1] Add quantity stepper to `app/src/screens/ProductDetailScreen.tsx`: add `selectedQuantity` state (default 1, reset to 1 after successful add); render "−" button (disabled at 1) and "+" button (disabled at `product.availableStock`); display current quantity between buttons; pass `selectedQuantity` to `useCart.addItem()` instead of hardcoded `1`; disable all stepper controls and "Add to Cart" when `!product.inStock`

**Checkpoint**: US1 is fully functional. Confirm T006 tests now pass. Manual test: add quantity 3 of any product, verify Cart shows correct quantity and line total.

---

## Phase 4: User Story 2 — Persistent Basket Navigation (Priority: P1)

**Goal**: Replace the temporary 2-second "View Cart →" button with a persistent cart icon in the navigation header on both `ProductListingScreen` and `ProductDetailScreen`, showing a live total-unit-count badge.

**Independent Test** (quickstart.md Scenario 5): Add any product to Cart, wait 30 seconds, confirm cart header icon is still visible. Tap it — confirm navigation to CartScreen.

### Tests for User Story 2

> **Write these tests FIRST and confirm they FAIL before implementing T010–T012.**

- [x] T008 [P] [US2] Write failing tests for cart header button on ProductListingScreen in `app/__tests__/ProductListingScreen.test.tsx`: (a) cart header button is rendered when cart has items; (b) badge shows total unit count (sum of quantities, not distinct product count); (c) tapping cart header button navigates to Cart; (d) cart header button renders even when cart is empty (shows 0)
- [x] T009 [P] [US2] Write failing tests for cart header button on ProductDetailScreen in `app/__tests__/ProductDetailScreen.test.tsx`: (a) cart header button is rendered persistently (not only after adding); (b) badge count updates immediately after `addItem` resolves; (c) tapping navigates to Cart

### Implementation for User Story 2

- [x] T010 [US2] Create `app/src/components/CartHeaderButton.tsx`: renders a touchable cart icon (text or Unicode "🛒" or "Cart") with a badge showing `totalUnits` as a number; props: `{ onPress: () => void; totalUnits: number }`; badge hidden (or shows "0") when `totalUnits === 0`
- [x] T011 [P] [US2] Add persistent cart header button to `app/src/screens/ProductListingScreen.tsx`: import `useCart` and compute `totalUnits = cart?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0`; call `navigation.setOptions({ headerRight: () => <CartHeaderButton onPress={() => navigation.navigate('Cart')} totalUnits={totalUnits} /> })` inside `useLayoutEffect([navigation, totalUnits])`; remove or keep temporary "View Cart →" feedback (the header button satisfies FR-006 regardless)
- [x] T012 [P] [US2] Add persistent cart header button to `app/src/screens/ProductDetailScreen.tsx`: same pattern as T011 — `useLayoutEffect` with `navigation.setOptions`; `totalUnits` derived from `cart` returned by `useCart`; badge updates immediately after `addItem` resolves because `useCart` updates `cart` state

**Checkpoint**: US2 is fully functional. Cart icon visible at all times on both screens with correct badge count. Confirm T008–T009 tests now pass.

---

## Phase 5: User Story 3 — Discount Eligibility Visible on Products (Priority: P2)

**Goal**: Surface product-specific promotion information: (a) BFF enriches `ProductView` with `applicablePromotions[]`; (b) ProductListingScreen shows a promotion badge on participating products; (c) ProductDetailScreen shows the promotion name and qualifying condition.

**Independent Test** (quickstart.md Scenario 7 + 8): On ProductListing, "Dark Chocolate Bar 100g", "Premium Ground Coffee 250g", and "Sourdough Bread 800g" each show a promotion label; the other 4 products show none. On ProductDetail for Coffee, "Coffee & Bread Bundle — Add a coffee and bread together for 15% off both" is displayed.

### Tests for User Story 3 — BFF

> **Write these tests FIRST and confirm they FAIL before implementing T017–T018.**

- [x] T013 [P] [US3] Write failing tests for `getApplicableDiscountsForProduct()` in `bff/test/discount.service.spec.ts`: (a) returns `disc-004` for `prod-006` (Dark Chocolate — buy-x-get-y); (b) returns `disc-002` for `prod-002` (Sourdough — bundle-percentage); (c) returns `disc-002` for `prod-005` (Coffee — bundle-percentage); (d) returns empty array for `prod-001` (Milk — no product-specific discounts); (e) spend-based discounts (`disc-001` percentage, `disc-003` fixed-amount) are never returned for any product
- [x] T014 [P] [US3] Write failing tests for enriched ProductView in `bff/test/product.service.spec.ts`: (a) `getAll()` returns products where `prod-006.applicablePromotions` contains `{id: 'disc-004', name: '3-for-2 Chocolate', description: ...}`; (b) `getById('prod-002')` returns `applicablePromotions` containing `disc-002`; (c) `getById('prod-001')` returns `applicablePromotions: []`

### Tests for User Story 3 — App

> **Write these tests FIRST and confirm they FAIL before implementing T019–T020.**

- [x] T015 [P] [US3] Write failing tests for promotion badges in `app/__tests__/ProductListingScreen.test.tsx`: (a) when product has `applicablePromotions: [{id: 'disc-004', name: '3-for-2 Chocolate', description: 'Buy 2, get 1 free'}]`, a promotion label containing "3-for-2 Chocolate" is rendered; (b) when product has `applicablePromotions: []`, no promotion label is rendered
- [x] T016 [P] [US3] Write failing tests for promotions section in `app/__tests__/ProductDetailScreen.test.tsx`: (a) when product has `applicablePromotions` with one entry, the section renders with promotion name and description; (b) when product has `applicablePromotions: []`, no promotions section is rendered; (c) when product has multiple promotions, all are shown

### Implementation for User Story 3 — BFF

- [x] T017 [US3] Add `getApplicableDiscountsForProduct(productId: string): PromotionSummary[]` to `bff/src/discount/discount.service.ts`: iterate active discounts; include if `type === 'buy-x-get-y' && rule.productId === productId` OR `type === 'bundle-percentage' && rule.requiredProductIds.includes(productId)`; exclude `percentage` and `fixed-amount` types; return `{id, name, description}[]`
- [x] T018 [US3] Inject `DiscountService` into `bff/src/product/product.service.ts` (constructor injection); in `getAll(activeCarts)` and `getById(id, activeCarts)`, call `this.discountService.getApplicableDiscountsForProduct(product.id)` and assign result to `applicablePromotions` in the returned `ProductView`

### Implementation for User Story 3 — App

- [x] T019 [P] [US3] Add promotion badge to product list items in `app/src/screens/ProductListingScreen.tsx`: in the FlatList `renderItem`, when `item.applicablePromotions.length > 0`, render a small label showing `item.applicablePromotions[0].name` (first promotion name only, space-constrained); no badge when array is empty
- [x] T020 [P] [US3] Add promotions section to `app/src/screens/ProductDetailScreen.tsx`: below the stock count display, when `product.applicablePromotions.length > 0`, render a section with heading "Promotions" and one row per promotion showing `promotion.name` and `promotion.description`; section is entirely absent when array is empty

**Checkpoint**: All three user stories are complete. Confirm T013–T016 tests now pass. Manual test: run all 10 quickstart.md integration scenarios.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T021 Run `npm test` in `bff/` and confirm all tests pass (including new T013, T014 tests)
- [x] T022 Run `npm test` in `app/` and confirm all tests pass (including new T006, T008, T009, T015, T016 tests)
- [x] T023 Run `npm run lint` in `bff/` and `npm run lint` in `app/` — fix any ESLint errors introduced by new code
- [x] T024 Walk through quickstart.md integration scenarios 1–10 end-to-end with BFF running locally and Expo app running

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (T001)**: Baseline check — no dependencies
- **Phase 2 (T002–T005)**: Depends on Phase 1 — **BLOCKS all user stories**
- **Phase 3 (US1, T006–T007)**: Depends on Phase 2 completion
- **Phase 4 (US2, T008–T012)**: Depends on Phase 2 completion — independent from US1 (can start in parallel)
- **Phase 5 (US3, T013–T020)**: Depends on Phase 2 completion — independent from US1/US2 but logically ordered after P1 stories
- **Phase 6 (T021–T024)**: Depends on all prior phases

### User Story Dependencies

- **US1 (P1)**: No dependencies on US2 or US3. Start immediately after Phase 2.
- **US2 (P1)**: No dependencies on US1 or US3. Start immediately after Phase 2 (parallel with US1).
- **US3 (P2)**: No functional dependencies on US1/US2, but P2 priority — implement after P1 stories.

### Within Each User Story

- TDD: Tests (T006, T008–T009, T013–T016) MUST be written and confirmed **failing** before their corresponding implementation tasks
- `CartHeaderButton` (T010) must be created before T011 and T012
- BFF service changes (T017) before BFF product service (T018) — `getApplicableDiscountsForProduct` must exist before it can be called
- T019 and T020 can run in parallel (different screens, no dependencies between them)

---

## Parallel Opportunities

### Phase 2 (within phase)
```
T002 (BFF types) can run in parallel with T003 (App types)
T004 and T005 (NestJS module wiring) can run in parallel with T002/T003
```

### Phase 3 & 4 (cross-story parallelism after Phase 2)
```
US1 stream: T006 → T007
US2 stream: T008, T009 [parallel] → T010 → T011, T012 [parallel]
```

### Phase 5 (within phase)
```
BFF tests:  T013 [P] and T014 [P] — parallel
App tests:  T015 [P] and T016 [P] — parallel (and also parallel with BFF tests)
BFF impl:   T017 → T018 (sequential: service method before it is called)
App impl:   T019 [P] and T020 [P] — parallel
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 — Baseline check
2. T002–T005 — Foundation
3. T006 — Write failing stepper tests
4. T007 — Implement stepper
5. **STOP and VALIDATE**: Confirm quantity=3 add works end-to-end

### Incremental Delivery

1. Phase 2 → Foundation ready
2. Phase 3 (US1) → Quantity selector working → Demo MVP
3. Phase 4 (US2) → Persistent cart nav → Demo improved UX
4. Phase 5 (US3) → Promotion badges → Demo full feature set
5. Phase 6 → Polish and validation

---

## Notes

- `[P]` tasks operate on different files and have no incomplete task dependencies — safe to run in parallel
- TDD is NON-NEGOTIABLE per Constitution Principle I — do not skip test tasks or write them after implementation
- The BFF `CartService.addItem(cartId, productId, quantity)` already supports multi-unit adds; US1 is purely a UI change
- `DiscountService.evaluate()` already stacks all qualifying discounts; no changes needed there
- Total tasks: 24 (T001–T024)
