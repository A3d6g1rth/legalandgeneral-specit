# Data Model: Cart UX Improvements

**Branch**: `003-cart-ux-improvements` | **Date**: 2026-03-08

---

## Entities (unchanged from existing implementation)

The following domain entities exist and are **not modified** by this feature:

- **Product** — purchasable item with name, price (pence), stockLevel, category
- **Discount** — promotional rule with name, description, type, rule, isActive
- **CartItem** — product in a Cart with quantity and snapshot unitPrice
- **Cart** — active shopping session with CartItems, status, timestamps
- **OrderSummary** — result of a successful Checkout

---

## View Type Changes (BFF → App contract)

### ProductView — extended with `applicablePromotions`

The existing `ProductView` type returned by `GET /products` and `GET /products/:id` is extended with a new field.

**Before:**
```typescript
interface ProductView {
  id: string;
  name: string;
  description: string;
  priceFormatted: string;
  pricePence: number;
  stockLevel: number;
  availableStock: number;
  category: string;
  inStock: boolean;
}
```

**After (this feature adds `applicablePromotions`):**
```typescript
interface ProductView {
  id: string;
  name: string;
  description: string;
  priceFormatted: string;
  pricePence: number;
  stockLevel: number;
  availableStock: number;
  category: string;
  inStock: boolean;
  applicablePromotions: PromotionSummary[];  // NEW — empty array if none
}

interface PromotionSummary {
  id: string;          // Discount ID (e.g., "disc-004")
  name: string;        // e.g., "3-for-2 Chocolate"
  description: string; // e.g., "Buy 2, get 1 free"
}
```

**Rules**:
- `applicablePromotions` is always present (never undefined/null); empty array `[]` when no promotions apply.
- Only `buy-x-get-y` and `bundle-percentage` discount types are included (product-specific promotions only).
- Spend-based discount types (`percentage`, `fixed-amount`) are excluded — they are basket-level, not product-level.
- Promotions are only included if `discount.isActive === true`.

---

## New Service Method

### `DiscountService.getApplicableDiscountsForProduct(productId: string): DiscountView[]`

Returns the subset of active discounts that are directly linked to the given product:
- `buy-x-get-y`: included if `rule.productId === productId`
- `bundle-percentage`: included if `rule.requiredProductIds.includes(productId)`
- `percentage`, `fixed-amount`: never included (not product-specific)

Returns `DiscountView[]` (id, name, description, isActive) — same type as `GET /discounts`.

---

## Validation Rules

| Field | Rule |
|---|---|
| `applicablePromotions` | Always array; computed at request time from active DiscountCatalogue |
| Quantity (add to cart) | Min: 1; Max: product.availableStock; validated by existing CartService |
| Cart badge count | Sum of `cartItem.quantity` for all items; computed client-side from CartView.items |

---

## Mapping: Existing Seed Data → Promotion Badges

| Product | Product ID | Promotion | Discount ID |
|---|---|---|---|
| Dark Chocolate Bar 100g | prod-006 | 3-for-2 Chocolate | disc-004 |
| Sourdough Bread 800g | prod-002 | Coffee & Bread Bundle | disc-002 |
| Premium Ground Coffee 250g | prod-005 | Coffee & Bread Bundle | disc-002 |

All other products (prod-001, prod-003, prod-004, prod-007) return `applicablePromotions: []`.
