# Research: Cart Quantity Accumulation & Stock Sync

**Feature**: 004-cart-quantity-sync | **Date**: 2026-03-09

No external research was required. All three bugs are in known, fully-readable code. Decisions below document the reasoning that informed each fix approach.

---

## Decision 1: Accumulation strategy in `CartService.addItem`

**Decision**: When `addItem` is called for a product already in the cart, accumulate: `newQty = existingQty + requestedQty`. Simultaneously fix validation to check `existingQty + requestedQty > available` (not just `requestedQty > available`).

**Rationale**: The current code at `cart.service.ts:89-91` replaces the `CartItem` when `existingIndex >= 0`. The stock check at line 77 validates only `quantity` (the incoming amount), not the resulting total, so both the data corruption and the stock-check bypass are in the same two-line fix. Fixing one without the other leaves a hole: after accumulation, a user could add units beyond stock if the check is not also updated.

**Alternatives considered**:
- Use `updateItem` under the hood (set total = existingQty + qty): rejected — `updateItem` is a SET operation by design; mixing semantics would confuse callers.
- Add a separate `/cart/:id/items/:productId/increment` endpoint: rejected — Principle V (scope discipline); modifying existing behaviour is sufficient.

---

## Decision 2: Client-side available stock derivation in `ProductDetailScreen`

**Decision**: Derive `effectiveAvailableStock` as `product.stockLevel - cartItemQty` where `cartItemQty` is the quantity for this product in the active cart from the `useCart` hook state. No additional network request after add-to-cart.

**Rationale**: The app's `Product` type already carries `stockLevel` (the raw committed stock, sent by the BFF). The `useCart` hook already holds the live cart state including quantities. After `addItem` resolves, the cart state updates and React re-renders — the derivation runs automatically with no extra fetch. The BFF is the authoritative enforcer (FR-009) so client-side staleness only affects display, not correctness.

**Alternatives considered**:
- Re-fetch the product via `getProductById` after each add: rejected — adds a network round-trip, increases flicker, and is unnecessary when the data is already available client-side (confirmed by clarification Q1).
- Re-fetch only when navigating back: rejected — stock display would be stale within the same session (clarification Q1, Option C).
- Use `product.availableStock` (BFF-computed at fetch time) directly: this is the current bug — it doesn't update after add-to-cart because the product data is not re-fetched.

---

## Decision 3: Stepper maximum bound source

**Decision**: Replace `product.availableStock` with `effectiveAvailableStock` (from Decision 2) as the upper bound for the quantity stepper and the out-of-stock guard on `ProductDetailScreen`.

**Rationale**: `product.availableStock` is BFF-computed at page load time. If the user has added items to the cart in this session, that value is stale for the purpose of the stepper ceiling. `effectiveAvailableStock = product.stockLevel - cartItemQty` is always up-to-date because it reacts to cart state changes. This fixes both Bug 2 (stale display) and Bug 3 (stepper allows over-limit increments) with one value.

**Alternatives considered**:
- Keep `product.availableStock` for display and add a separate guard only on the stepper: rejected — two sources of truth for the same concept in one screen; confusing and fragile.
- Cap `selectedQuantity` on add success: rejected — doesn't fix the display and doesn't prevent the user from incrementing past available before the add.
