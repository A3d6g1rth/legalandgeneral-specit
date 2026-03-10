# Quickstart: Fix Stale Stock Labels on Product Listing

**Feature**: 005-fix-listing-stock | **Date**: 2026-03-09

---

## Scenario 1: Out-of-stock badge appears after full reservation (primary bug fix)

**Setup**: Product `prod-002` has `stockLevel = 5`.

```
Listing page loads → prod-002 shows "In Stock" ✓

User navigates to prod-002 detail page and adds 5 units to cart.
User navigates back to listing page.

Expected: prod-002 shows "Out of Stock" ✓
Previously: prod-002 still showed "In Stock" (stale label) ✗
```

---

## Scenario 2: Partial reservation does not trigger out-of-stock (no false negative)

**Setup**: Product `prod-001` has `stockLevel = 50`.

```
User adds 3 units of prod-001 to cart.
Listing page: prod-001 effectiveInStock = 50 - 3 = 47 > 0

Expected: prod-001 shows "In Stock" ✓ (partial reservation, still in stock)
```

---

## Scenario 3: Badge reverts when cart is reset (consistency)

**Setup**: Cart contained all 5 units of `prod-002`.

```
User resets cart (cart expires or items removed).
Cart state: no items for prod-002 → cartItemQty = 0

Listing page: prod-002 effectiveInStock = 5 - 0 = 5 > 0
Expected: prod-002 shows "In Stock" ✓
```

---

## Scenario 4: Products not in cart are unaffected (no regression)

**Setup**: Cart contains only `prod-001`.

```
prod-003 (not in cart): effectiveInStock = stockLevel - 0 = stockLevel > 0
Expected: prod-003 stock badge unchanged from BFF-computed value ✓
```

---

## Running tests

```bash
cd app && npx jest --testPathPattern="ProductListingScreen.test"
```

Test coverage: `app/__tests__/ProductListingScreen.test.tsx`
