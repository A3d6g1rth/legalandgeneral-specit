# Data Model: Cart Quantity Accumulation & Stock Sync

**Feature**: 004-cart-quantity-sync | **Date**: 2026-03-09

No new entities or fields are introduced. This document captures the **behavioural invariants** being corrected and the **derived value** added to the client screen.

---

## CartItem (BFF domain — `bff/src/types/domain.ts`)

Unchanged shape. Behavioural invariant corrected:

| Field | Type | Constraint (after fix) |
|-------|------|------------------------|
| `productId` | `string` | Unique per cart — identity key |
| `quantity` | `number` | ≥ 1; MUST be the **accumulated total** for this product in this cart, not just the last-added amount |
| `unitPrice` | `number` | Snapshot of `Product.price` at first add-time (pence); unchanged on subsequent adds |

**Invariant (corrected)**: `CartService.addItem(cartId, productId, qty)` MUST result in `CartItem.quantity = previousQty + qty` when the product is already in the cart. It MUST NOT set `quantity = qty`.

**Validation invariant (corrected)**: Before accumulation, the BFF MUST check `previousQty + qty ≤ availableStock` (where `availableStock = product.stockLevel - otherActiveCartsReserved`). The previous check of `qty ≤ availableStock` was incorrect when the cart already held units.

---

## ProductView (BFF view — `bff/src/product/product.service.ts`)

Unchanged shape. Existing fields used by the client-side fix:

| Field | Type | Notes |
|-------|------|-------|
| `stockLevel` | `number` | Raw committed stock; decremented only on successful Checkout. Used as the base for client-side derivation. |
| `availableStock` | `number` | BFF-computed at request time: `stockLevel - totalReserved(allActiveCarts)`. Correct at fetch time; may be stale if cart changes after fetch. |
| `inStock` | `boolean` | `availableStock > 0` at fetch time; stale for same reason. |

---

## Derived Value: `effectiveAvailableStock` (client-side, `ProductDetailScreen.tsx`)

Not a stored field — computed reactively in the screen:

```
effectiveAvailableStock = product.stockLevel
                        − (cart?.items.find(i => i.productId === product.id)?.quantity ?? 0)
```

| Component | Source |
|-----------|--------|
| `product.stockLevel` | Fetched once on screen mount from BFF; stable unless Checkout occurs |
| `cartItemQty` | Live from `useCart()` hook state; updates immediately after `addItem` resolves |

**Usage in screen**:
- Displayed as "X in stock" / "Out of stock"
- Stepper increment disabled when `selectedQuantity >= effectiveAvailableStock`
- Add to Cart button disabled when `effectiveAvailableStock <= 0`
- `isOutOfStock = effectiveAvailableStock <= 0`
