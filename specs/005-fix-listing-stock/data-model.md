# Data Model: Fix Stale Stock Labels on Product Listing

**Feature**: 005-fix-listing-stock | **Date**: 2026-03-09

No new entities or fields. This document captures the derived value computed in the listing screen.

---

## Derived Value: `effectiveInStock` (client-side, per product row in `ProductListingScreen`)

Not a stored field — computed inline within `renderItem`:

```
effectiveInStock = (item.stockLevel - cartItemQty) > 0
cartItemQty      = cart?.items.find(i => i.productId === item.id)?.quantity ?? 0
```

| Component | Source |
|-----------|--------|
| `item.stockLevel` | BFF-fetched on screen mount; stable within session unless checkout occurs |
| `cartItemQty` | Live from `useCart()` cart state; updates immediately after any cart mutation |

**Usage**:
- Badge text: `effectiveInStock ? 'In Stock' : 'Out of Stock'`
- Badge style: `effectiveInStock ? styles.inStock : styles.outOfStock`

**Consistency note**: This value mirrors `effectiveAvailableStock > 0` from `ProductDetailScreen` (feature 004). The listing page needs only the boolean (in-stock / out-of-stock); the detail page also needs the numeric count for the stepper and stock text.
