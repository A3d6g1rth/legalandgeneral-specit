# Research: Cart UX Improvements

**Branch**: `003-cart-ux-improvements` | **Date**: 2026-03-08

---

## Decision 1: How to expose promotion data on products

**Decision**: Enrich the BFF `ProductView` response with an `applicablePromotions` array.

**Rationale**: Constitution Principle III (BFF-First) mandates that the API shape is determined by the mobile client's needs. The product listing and product detail screens both need to know which promotions apply to each product. Fetching `/discounts` separately in the app and doing client-side cross-referencing duplicates server-side logic, violates the BFF-First principle, and forces the mobile client to understand internal discount rule structure (`requiredProductIds`, `productId`, etc.). Enriching the ProductView keeps the client simple and the business rule in the BFF.

**Alternatives considered**:
- *App fetches /discounts and cross-references*: Rejected — violates BFF-First; leaks DiscountRule internals to client; requires app to understand discount type variants.
- *New /products/:id/promotions endpoint*: Rejected — over-engineers for one extra field; adds round-trip; doesn't serve the listing screen efficiently.

---

## Decision 2: Which discount types show product-level promotion badges

**Decision**: Only `buy-x-get-y` and `bundle-percentage` discounts generate product-level promotion badges. Spend-based discounts (`percentage`, `fixed-amount`) do NOT appear as per-product badges.

**Rationale**: Spend-based promotions (Summer Sale at £20+ spend, Big Basket Reward at £35+) apply to the entire basket, not to specific products. Displaying them as per-product badges would be misleading (every product would show a badge). The two discounts that the spec specifically calls out — "3-for-2 Chocolate" and "Coffee & Bread Bundle" — are both product-specific types. The spec says "products that are part of at least one active promotion" which canonically means product-linked rules.

**Alternatives considered**:
- *Show all active discounts on all products*: Rejected — confusing UX; spend-based promotions don't meaningfully describe individual products.
- *Show spend-based discounts only on cart/checkout screens*: Accepted as out-of-scope for this feature (already implemented at checkout).

---

## Decision 3: Quantity selector UX pattern

**Decision**: Stepper with `−` and `+` buttons flanking a numeric display.

**Rationale**: Steppers are the standard pattern for small integer selection in retail mobile apps (Amazon, Tesco, ASDA). They work identically on web and native, are touch-friendly, and are visually unambiguous. The quantity is bounded 1–availableStock, so a dropdown would need dynamic population and a text input requires validation; both add complexity without benefit for typical quantities (1–10).

**Alternatives considered**:
- *Text input*: Rejected — requires parsing, validation, keyboard dismissal, and is error-prone on mobile.
- *Dropdown / Picker*: Rejected — poor UX for large stock levels; requires dynamic option list; inconsistent behaviour across web/native in Expo.

---

## Decision 4: Persistent cart icon placement

**Decision**: Each screen sets its own header right button via `navigation.setOptions` inside `useLayoutEffect`, using a shared `CartHeaderButton` component that reads the cart count from `useCart`.

**Rationale**: AppNavigator cannot access `useCart` directly (it is outside the cart context/hook lifecycle). The cleanest cross-platform approach is `navigation.setOptions` called per-screen, which is the standard React Navigation pattern for dynamic headers. A shared `CartHeaderButton` component prevents code duplication across `ProductListingScreen` and `ProductDetailScreen`.

**Alternatives considered**:
- *Tab bar with cart tab*: Rejected — the app uses a stack navigator; switching to a bottom tab navigator is an architectural change out of scope and would require significant navigation refactor.
- *Floating action button (FAB) rendered inside each screen*: Rejected — FABs conflict with the scroll content area and the existing screen layouts; header placement is cleaner and conventional.
- *Context/Provider wrapping AppNavigator*: Rejected — over-engineers; `useCart` is already available in each screen where it is needed.

---

## Decision 5: Badge count calculation

**Decision**: Total unit count across all CartItems (sum of quantities), not count of distinct products.

**Rationale**: Clarified in speckit.clarify session (2026-03-08). Aligns with retail industry standard (Amazon, Tesco). Matches FR-007 as updated: "total unit count across all Cart items".

---

## Existing Codebase Findings

### BFF — already correct
- `DiscountService.evaluate()` already applies all qualifying discounts and stacks them (Constitution Principle IV, and matches the stacking clarification).
- `CartService.addItem()` already accepts a `quantity` parameter — the BFF is already capable of handling multiple units per add. Only the UI hardcodes quantity=1.
- All 4 discounts are already seeded: disc-002 (Coffee & Bread Bundle) and disc-004 (3-for-2 Chocolate) match the clarified seed data.

### App — gaps identified
1. `ProductDetailScreen` calls `addItem(productId, 1)` — hardcoded quantity.
2. No quantity stepper exists on `ProductDetailScreen`.
3. The "View Cart →" button is temporary (disappears after 2 seconds via `addedFeedback` state); no persistent cart navigation exists.
4. `ProductListingScreen` has no cart indicator and no promotion badges.
5. `ProductDetailScreen` has no promotion information.
6. Neither screen uses cart context to display item count.

### BFF — gaps identified
1. `ProductView` does not include promotion data.
2. `DiscountService` has no method to query applicable discounts for a specific product.

### No-change areas
- `CartService`, `CheckoutService`, `DiscountService.evaluate()`: No changes needed — domain invariants and discount stacking already correctly implemented.
- `useCart` hook: No changes needed — `addItem(productId, quantity)` signature already correct.
- Navigation structure: Stack navigator stays; header button pattern used.
