# Research: Fix Stale Stock Labels on Product Listing

**Feature**: 005-fix-listing-stock | **Date**: 2026-03-09

No external research required. The fix pattern is established by feature 004. This document records the decisions that govern the implementation.

---

## Decision 1: Client-side derivation mirrors feature 004 pattern

**Decision**: Derive `effectiveInStock` per product in the `renderItem` callback as `(item.stockLevel - cartItemQty) > 0`, where `cartItemQty = cart?.items.find(i => i.productId === item.id)?.quantity ?? 0`.

**Rationale**: Feature 004 already resolved this approach for `ProductDetailScreen`. The same arguments apply: `stockLevel` is present on the product data, `cart` state is already available via `useCart()` on this screen, and no additional network request is needed. Consistency between the two screens is a secondary benefit.

**Alternatives considered**:
- Re-fetch the product list after every cart change: rejected — unnecessary network traffic; the data needed is already in memory.
- Add `effectiveInStock` to the BFF's `ProductView` response: rejected — the BFF already returns the correct `inStock` at request time; making the BFF aware of a specific client's session state would require session coupling, contradicting the stateless API design.

---

## Decision 2: Stock badge style also derived from `effectiveInStock`

**Decision**: Both the badge text (`"In Stock"` / `"Out of Stock"`) and the badge visual style (`styles.inStock` / `styles.outOfStock`) are driven by `effectiveInStock`, not `item.inStock`.

**Rationale**: Showing "Out of Stock" text in green (or "In Stock" text in red) would be misleading. Both the label and the style must be consistent with the derived value.

**Alternatives considered**:
- Use `item.inStock` for style and `effectiveInStock` for text: rejected — visually inconsistent and confusing.

---

## Decision 3: No changes to BFF, `useCart`, or `ProductListingScreen` data fetching

**Decision**: The fix is limited to the `renderItem` JSX within `ProductListingScreen`. No hooks, no services, no new state are added.

**Rationale**: Constitution Principle V (Scope Discipline). The cart state is already subscribed via `useCart()`. React's reactivity handles re-rendering when `cart` changes. The fix is a one-expression change inside `renderItem`.
