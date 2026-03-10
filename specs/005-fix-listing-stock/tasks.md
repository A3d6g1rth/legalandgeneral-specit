# Tasks: Fix Stale Stock Labels on Product Listing

**Input**: Design documents from `/specs/005-fix-listing-stock/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, quickstart.md ✓

**Organization**: Single user story — one phase for tests (TDD), one phase for implementation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1)

---

## Phase 1: Setup

**Purpose**: Verify baseline is green before any changes.

- [x] T001 Confirm existing app test suite passes: `cd app && npx jest`

---

## Phase 2: User Story 1 — Stock Label Reflects Cart Reservations on Listing Page (Priority: P1) 🎯 MVP

**Goal**: Replace `item.inStock` with a client-side `effectiveInStock` derivation in `ProductListingScreen.renderItem` so the stock badge reflects the shopper's active cart reservations in real time.

**Independent Test**: Run `cd app && npx jest --testPathPattern="ProductListingScreen.test"` — all new tests must be RED before T003 and GREEN after.

### Tests for User Story 1 (TDD — write FIRST, confirm RED before implementation)

> **⚠️ CONSTITUTION MANDATE: These tests MUST be written and confirmed FAILING before T003 runs.**

- [x] T002 [US1] Write failing tests for `effectiveInStock` badge logic in `app/__tests__/ProductListingScreen.test.tsx`:
  - Scenario 1: product with `stockLevel: 5`, cart has 5 units of that product → badge shows "Out of Stock"
  - Scenario 2: product with `stockLevel: 50`, cart has 3 units → badge shows "In Stock"
  - Scenario 3: cart reset (no items) after full reservation → badge reverts to "In Stock"
  - Scenario 4: product not in cart → badge unchanged from BFF value
  - Use a `makeCartWith(productId, quantity)` helper (same pattern as `ProductDetailScreen.test.tsx`)
  - Confirm all new tests are RED before proceeding

### Implementation for User Story 1

- [x] T003 [US1] Implement `effectiveInStock` derivation in `app/src/screens/ProductListingScreen.tsx` (depends on T002 RED):
  - Inside `renderItem`, compute:
    ```typescript
    const cartItemQty = cart?.items.find(i => i.productId === item.id)?.quantity ?? 0;
    const effectiveInStock = (item.stockLevel - cartItemQty) > 0;
    ```
  - Replace `item.inStock` with `effectiveInStock` for badge text: `effectiveInStock ? 'In Stock' : 'Out of Stock'`
  - Replace `item.inStock` with `effectiveInStock` for badge style: `effectiveInStock ? styles.inStock : styles.outOfStock`
  - No other changes — no new hooks, no new state, no BFF changes (research.md Decision 3)

**Checkpoint**: All T002 tests must now be GREEN. Run `cd app && npx jest --testPathPattern="ProductListingScreen.test"`.

---

## Phase 3: Polish & Validation

- [x] T004 Run full app test suite and confirm no regressions: `cd app && npx jest`
- [x] T005 [P] Run TypeScript type-check: `cd app && npx tsc --noEmit`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — run immediately
- **Phase 2 (User Story 1)**: Depends on Phase 1 passing
  - T002 (tests) MUST complete and be confirmed RED before T003 (implementation)
  - T003 (implementation) depends on T002 existing and failing
- **Phase 3 (Polish)**: Depends on Phase 2 checkpoint passing (all T002 tests GREEN)

### Within User Story 1

1. T002 — write tests → confirm RED
2. T003 — implement fix → confirm GREEN
3. Checkpoint validation

### Parallel Opportunities

- T004 and T005 (Phase 3) can run in parallel — different tools, same codebase

---

## Parallel Example: Phase 3

```bash
# Run simultaneously after Phase 2 checkpoint:
Task: "cd app && npx jest"
Task: "cd app && npx tsc --noEmit"
```

---

## Implementation Strategy

### MVP (Single Story — complete feature)

1. Complete Phase 1: Verify baseline green
2. T002: Write failing tests → confirm RED
3. T003: Implement `effectiveInStock` in `renderItem` → confirm GREEN
4. Phase 3: Full suite + type-check

This is the complete feature — there is only one user story.

---

## Notes

- `stockLevel` is confirmed present on product data (spec.md Assumptions)
- `useCart` is already imported on `ProductListingScreen` — `cart` state is available without new hooks
- Both badge text AND badge style must use `effectiveInStock` (research.md Decision 2)
- Fix is confined to `renderItem` JSX — no changes outside this callback (research.md Decision 3)
- Mirrors the `effectiveAvailableStock` pattern from feature 004 (`ProductDetailScreen`)
