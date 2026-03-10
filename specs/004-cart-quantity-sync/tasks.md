# Tasks: Cart Quantity Accumulation & Stock Sync

**Input**: Design documents from `/specs/004-cart-quantity-sync/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/api.md ✓, quickstart.md ✓

**Tests**: TDD is NON-NEGOTIABLE per Constitution Principle I. Failing tests MUST be written and confirmed failing before each implementation task.

**Organization**: Three user stories across two files (BFF service + app screen). US2 and US3 share the same screen file; US3 implementation is largely resolved by US2's fix.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup (Baseline Verification)

**Purpose**: Confirm the existing test suite is green before touching anything.

- [x] T001 Verify all BFF tests pass with `cd bff && npm test` and all app tests pass with `cd app && npx jest` — establishes a clean baseline

---

## Phase 2: Foundational

**Purpose**: No new infrastructure required. Existing `CartService`, `ProductDetailScreen`, and test files are the targets. No blocking prerequisites beyond T001.

**⚠️ CRITICAL**: T001 must be green before any story work begins.

---

## Phase 3: User Story 1 — Cart Quantity Accumulates on Repeat Adds (Priority: P1) 🎯 MVP

**Goal**: Fix `CartService.addItem` so repeated adds to the same product accumulate rather than replace, and tighten the stock validation to check the new total.

**Independent Test**: Add a product twice via two separate `addItem` calls; assert the cart item quantity equals the sum.

### Tests for User Story 1

> **Write these first — confirm RED before T003**

- [x] T002 [US1] Write failing test: `addItem` with existing CartItem accumulates quantity (not replaces) in `bff/test/cart.service.spec.ts`
- [x] T003 [US1] Write failing test: `addItem` throws INSUFFICIENT_STOCK when `existingQty + requestedQty > availableStock` in `bff/test/cart.service.spec.ts`

### Implementation for User Story 1

- [x] T004 [US1] Fix `CartService.addItem` validation in `bff/src/cart/cart.service.ts`: change stock check from `quantity > available` to `existingQty + quantity > available` (where `existingQty` is the current cart item quantity for this product, defaulting to 0 if not present)
- [x] T005 [US1] Fix `CartService.addItem` accumulation in `bff/src/cart/cart.service.ts`: when `existingIndex >= 0`, set `quantity: cart.items[existingIndex].quantity + quantity` instead of replacing the CartItem

**Checkpoint**: Run `cd bff && npm test` — T002 and T003 tests must now pass. All other BFF tests must remain green.

---

## Phase 4: User Story 2 — Available Stock Reflects Cart Reservations (Priority: P2)

**Goal**: Compute `effectiveAvailableStock` client-side in `ProductDetailScreen` as `product.stockLevel − cartItemQty`, replacing the stale `product.availableStock` field for display purposes.

**Independent Test**: Add a product to the cart, then verify the screen renders the reduced stock count without a page reload.

### Tests for User Story 2

> **Write these first — confirm RED before T007**

- [x] T006 [US2] Write failing tests in `app/__tests__/ProductDetailScreen.test.tsx` covering:
  - "shows updated available stock after add to cart (derived from stockLevel − cartItemQty)"
  - "shows Out of Stock when entire stockLevel is reserved in cart"
  - "Add to Cart button is disabled when effectiveAvailableStock is 0"

### Implementation for User Story 2

- [x] T007 [US2] In `app/src/screens/ProductDetailScreen.tsx`: derive `effectiveAvailableStock` from the cart hook state — compute `cartItemQty` as `cart?.items.find(i => i.productId === product.id)?.quantity ?? 0`, then `effectiveAvailableStock = product.stockLevel - cartItemQty`
- [x] T008 [US2] In `app/src/screens/ProductDetailScreen.tsx`: replace all uses of `product.availableStock` with `effectiveAvailableStock` for: the stock display text, the `isOutOfStock` flag, and the "Add to Cart" disabled condition

**Checkpoint**: Run `cd app && npx jest ProductDetailScreen` — T006 tests must now pass.

---

## Phase 5: User Story 3 — Quantity Stepper Respects Updated Available Stock (Priority: P3)

**Goal**: The stepper increment button must be disabled when `selectedQuantity >= effectiveAvailableStock`. This is largely resolved by Phase 4, but requires explicit test coverage and a targeted code review of the increment disabled condition.

**Independent Test**: After adding units to the cart, verify the stepper increment is disabled before reaching the original `stockLevel` ceiling.

### Tests for User Story 3

> **Write these first — confirm RED before T010**

- [x] T009 [US3] Write failing tests in `app/__tests__/ProductDetailScreen.test.tsx` covering:
  - "stepper increment is disabled when selectedQuantity equals effectiveAvailableStock"
  - "stepper increment allows up to effectiveAvailableStock, not stockLevel"
  - "stepper and Add to Cart are both disabled when effectiveAvailableStock is 0"
  - "no regression: stepper max is still stockLevel when cart has 0 of this product"

### Implementation for User Story 3

- [x] T010 [US3] In `app/src/screens/ProductDetailScreen.tsx`: update the quantity increment `disabled` condition and the `increment` callback's upper bound clamp to use `effectiveAvailableStock` instead of `product.availableStock`

**Checkpoint**: Run `cd app && npx jest ProductDetailScreen` — all T009 tests must now pass.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T011 [P] Run full BFF test suite `cd bff && npm test` — all tests pass, no regressions
- [x] T012 [P] Run full app test suite `cd app && npx jest` — all tests pass, no regressions
- [x] T013 Run TypeScript compile check in both projects: `cd bff && npx tsc --noEmit && cd ../app && npx tsc --noEmit`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — run immediately
- **Phase 2 (Foundational)**: Depends on Phase 1
- **Phase 3 (US1)**: Depends on Phase 1 baseline — independent of US2/US3
- **Phase 4 (US2)**: Depends on Phase 1 — independent of US1 (different file)
- **Phase 5 (US3)**: Depends on Phase 4 (same file, same derived value)
- **Phase 6 (Polish)**: Depends on all story phases complete

### User Story Dependencies

- **US1 (P1)**: Independent — only touches `bff/src/cart/cart.service.ts` and `bff/test/cart.service.spec.ts`
- **US2 (P2)**: Independent of US1 — only touches `app/src/screens/ProductDetailScreen.tsx` and `app/__tests__/ProductDetailScreen.test.tsx`
- **US3 (P3)**: Depends on US2 — same screen file; `effectiveAvailableStock` from T007/T008 is the prerequisite

### Within Each User Story (TDD cycle)

- Tests MUST be written and confirmed FAILING before implementation
- T002 → T003 → T004 → T005 (US1, sequential, same file)
- T006 → T007 → T008 (US2, sequential, same file)
- T009 → T010 (US3, sequential, same file)

### Parallel Opportunities

- US1 tasks (T002–T005) can run in parallel with US2 tasks (T006–T008) — different files
- T011 and T012 (polish) can run in parallel — different projects

---

## Parallel Example

```bash
# US1 and US2 can be worked in parallel by two developers:
Developer A: T002 → T003 → T004 → T005   (bff/cart.service.ts)
Developer B: T006 → T007 → T008           (app/ProductDetailScreen.tsx)

# After both complete:
Developer A or B: T009 → T010             (app/ProductDetailScreen.tsx, US3)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 — baseline green
2. T002 → T003 — failing tests (RED)
3. T004 → T005 — fix (GREEN)
4. **STOP and VALIDATE**: `cd bff && npm test` — all pass

### Incremental Delivery

1. T001 — baseline
2. US1 (T002–T005) — BFF fix, independently testable
3. US2 (T006–T008) — screen fix, independently testable
4. US3 (T009–T010) — stepper guard, depends on US2
5. T011–T013 — full suite clean

---

## Notes

- Constitution Principle I is non-negotiable: no implementation task begins without a confirmed failing test
- T010 may be a very small change (or no-op) if T007/T008 already updated the increment condition — still write T009 tests first to confirm
- `unitPrice` on CartItem is NOT updated on subsequent adds — only quantity accumulates (per data-model.md)
- `product.availableStock` (BFF-computed, stale) must NOT be used anywhere in `ProductDetailScreen` after this fix — use `effectiveAvailableStock` throughout
