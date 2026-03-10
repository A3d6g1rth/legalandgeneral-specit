# Quickstart: Cart Quantity Accumulation & Stock Sync

**Feature**: 004-cart-quantity-sync | **Date**: 2026-03-09

Integration test scenarios that validate all three bugs are fixed end-to-end.

---

## Scenario 1: Cart quantity accumulates on repeat adds (Bug 1)

**Setup**: Product `prod-001` has `stockLevel = 50`, no other active carts.

```
POST /cart                           → { cartId: "cart-1" }
POST /cart/cart-1/items              → { productId: "prod-001", quantity: 2 }
  Expected cart item quantity: 2

POST /cart/cart-1/items              → { productId: "prod-001", quantity: 3 }
  Expected cart item quantity: 5     ← NOT 3 (the bug was replacing with 3)
```

---

## Scenario 2: Validation correctly rejects over-limit accumulated adds (FR-009)

**Setup**: Product `prod-001` has `stockLevel = 5`, cart already contains 3 units.

```
POST /cart/cart-1/items              → { productId: "prod-001", quantity: 3 }
  Expected: 400 INSUFFICIENT_STOCK
  Reason: existing 3 + requested 3 = 6 > available 5
           ← Previously would pass (3 ≤ 5) and replace with 3, masking the bug
```

---

## Scenario 3: Available stock display updates after add (Bug 2)

**Setup**: Product loaded with `stockLevel = 10`, cart starts empty.

```
Screen mounts → product.stockLevel = 10, cartItemQty = 0
  effectiveAvailableStock = 10 − 0 = 10 ✓

User adds 3 → cart updates → cartItemQty = 3
  effectiveAvailableStock = 10 − 3 = 7 ✓  (screen shows "7 in stock")
  Previously: screen still showed "10 in stock" (stale availableStock)
```

---

## Scenario 4: Stepper maximum respects updated available stock (Bug 3)

**Setup**: Same as Scenario 3, after user has added 3 units.

```
effectiveAvailableStock = 7
selectedQuantity can be incremented from 1 to 7
  At selectedQuantity = 7: increment button is disabled ✓
  Previously: increment allowed up to product.availableStock (10 at load time)
```

---

## Scenario 5: Out-of-stock state when fully reserved (FR-005)

**Setup**: Product `stockLevel = 3`, user has 3 in cart.

```
effectiveAvailableStock = 3 − 3 = 0
  "Out of stock" shown ✓
  Stepper disabled ✓
  "Add to Cart" button disabled ✓
```

---

## Running tests

```bash
# BFF tests
cd bff && npm test

# App tests
cd app && npx jest
```

All scenarios above have corresponding unit/integration tests in:
- `bff/test/cart.service.spec.ts`
- `app/__tests__/ProductDetailScreen.test.tsx`
