# Data Model: Retail Shopping App

**Branch**: `001-retail-shopping-app` | **Date**: 2026-03-08
**Storage**: In-memory only (TypeScript Map/Array singletons). Nothing persists across
BFF restarts.

---

## Entities

### Product

Represents a purchasable item in the ProductCatalogue. StockLevel changes at runtime
as Carts check out; name, price, description, and category do not.

```typescript
interface Product {
  id: string;               // UUID, assigned at seed time
  name: string;             // e.g. "Sourdough Bread"
  description: string;      // e.g. "Hand-crafted 800g sourdough loaf"
  price: number;            // price in pence (integer), e.g. 250 = £2.50
  stockLevel: number;       // committed available stock (≥ 0); decremented on Checkout
  category: ProductCategory;
}

type ProductCategory =
  | 'dairy'
  | 'bakery'
  | 'eggs'
  | 'oils'
  | 'coffee'
  | 'confectionery'
  | 'beverages';
```

**Invariants**:
- `stockLevel` MUST be ≥ 0 at all times.
- `stockLevel` is decremented only on successful Checkout, never on reservation.
- `price` is stored in pence (integer) to avoid floating-point rounding errors.

**Seed data** (minimum 5 products):

| ID | Name | Category | Price (pence) | Initial Stock |
|----|------|----------|--------------|---------------|
| prod-001 | Organic Whole Milk 2L | dairy | 160 | 50 |
| prod-002 | Sourdough Bread 800g | bakery | 250 | 30 |
| prod-003 | Free-Range Eggs 12-pack | eggs | 300 | 25 |
| prod-004 | Extra Virgin Olive Oil 500ml | oils | 699 | 20 |
| prod-005 | Premium Ground Coffee 250g | coffee | 750 | 15 |
| prod-006 | Dark Chocolate Bar 100g | confectionery | 200 | 40 |
| prod-007 | Sparkling Water 1L | beverages | 89 | 100 |

---

### Cart

Represents an active Customer shopping session. A Cart is created when a Customer
first starts shopping. It holds CartItems and tracks the last-activity timestamp used
for the CartInactivity timeout.

```typescript
interface Cart {
  id: string;                // UUID
  items: CartItem[];
  status: CartStatus;
  createdAt: Date;
  lastActiveAt: Date;        // updated on every add/update/remove mutation
}

type CartStatus = 'active' | 'checked-out' | 'expired';
```

**Invariants**:
- A Cart with `status !== 'active'` MUST NOT be mutated.
- A Cart with `status !== 'active'` MUST NOT be checked out.
- `lastActiveAt` MUST be updated on every CartItem add, update, or remove.
- A Cart whose `lastActiveAt` is more than 120 seconds in the past MUST be expired
  (status set to `'expired'`) and its StockReservations released.

**State transitions**:
```
active ──[checkout success/fail]──▶ checked-out
active ──[2-min inactivity]───────▶ expired
```

---

### CartItem

A single Product entry within a Cart, with the Customer's chosen quantity.

```typescript
interface CartItem {
  productId: string;    // references Product.id
  quantity: number;     // positive integer (≥ 1)
  unitPrice: number;    // snapshot of Product.price at time of add (pence)
}
```

**Invariants**:
- `quantity` MUST be ≥ 1. Updating quantity to 0 is equivalent to removing the CartItem.
- `unitPrice` is snapshotted at add-time and does not change with Product.price updates.
- A Cart MUST NOT contain two CartItems with the same `productId`; updating quantity
  replaces the existing CartItem.

---

### StockReservation (derived, not persisted as a separate entity)

StockReservations are not stored as independent records. They are derived from the
`items` array of all active Carts.

```typescript
// Derived computation — not a stored entity
function totalReserved(productId: string, allCarts: Cart[]): number {
  return allCarts
    .filter(c => c.status === 'active')
    .flatMap(c => c.items)
    .filter(i => i.productId === productId)
    .reduce((sum, i) => sum + i.quantity, 0);
}

function availableStock(product: Product, allCarts: Cart[]): number {
  return product.stockLevel - totalReserved(product.id, allCarts);
}
```

**Why derived**: Keeping reservations as a derived view of Cart state eliminates an
entire category of consistency bugs (reservation ≠ cart mismatch). It is the simplest
correct model (Constitution V).

---

### Discount

A promotional rule evaluated automatically at Checkout. All active Discounts are
evaluated; all that qualify are applied.

```typescript
interface Discount {
  id: string;
  name: string;
  description: string;
  type: DiscountType;
  rule: DiscountRule;
  isActive: boolean;
}

type DiscountType =
  | 'percentage'          // % off subtotal, conditional on min spend
  | 'fixed-amount'        // fixed £ off, conditional on min spend
  | 'bundle-percentage'   // % off when Cart contains specific product combination
  | 'buy-x-get-y';        // get Y free when buying X of a product

type DiscountRule =
  | { type: 'percentage';        minSpendPence: number; percentageOff: number }
  | { type: 'fixed-amount';      minSpendPence: number; amountOffPence: number }
  | { type: 'bundle-percentage'; requiredProductIds: string[]; percentageOff: number }
  | { type: 'buy-x-get-y';       productId: string; buyQuantity: number; getQuantity: number };
```

**Seed data**:

| ID | Name | Type | Rule |
|----|------|------|------|
| disc-001 | Summer Sale | `percentage` | 10% off, min spend £20.00 |
| disc-002 | Coffee & Bread Bundle | `bundle-percentage` | 15% off, requires prod-002 + prod-005 |
| disc-003 | Big Basket Reward | `fixed-amount` | £5.00 off, min spend £35.00 |
| disc-004 | 3-for-2 Chocolate | `buy-x-get-y` | Buy 2 of prod-006, get a 3rd free (saving = 1 × unitPrice) |

---

### OrderSummary

Returned to the Customer on a successful Checkout. Immutable record of what was
purchased and what was paid.

```typescript
interface OrderSummary {
  orderId: string;             // UUID
  cartId: string;
  items: OrderLineItem[];
  subtotalPence: number;       // sum of (unitPrice × quantity) before discounts
  appliedDiscounts: AppliedDiscount[];
  totalPence: number;          // subtotal minus total discount amount
  checkedOutAt: string;        // ISO 8601 datetime
}

interface OrderLineItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPricePence: number;
  lineTotalPence: number;      // unitPrice × quantity
}

interface AppliedDiscount {
  discountId: string;
  discountName: string;
  savingPence: number;         // amount saved by this discount
}
```

---

### CheckoutFailure

Returned when Checkout is blocked due to insufficient stock.

```typescript
interface CheckoutFailure {
  reason: 'INSUFFICIENT_STOCK';
  insufficientItems: InsufficientItem[];
}

interface InsufficientItem {
  productId: string;
  productName: string;
  requestedQuantity: number;
  availableQuantity: number;   // what is actually available at time of checkout attempt
}
```

---

## In-Memory Store Layout (BFF)

```typescript
// Singletons owned by their respective NestJS services

// ProductService
products: Map<string, Product>           // key = product.id

// CartService
carts: Map<string, Cart>                 // key = cart.id

// DiscountService
discounts: Map<string, Discount>         // key = discount.id
```

No inter-service Map references. Services call each other via NestJS DI injection.

---

## Entity Relationships

```
Customer (session)
  │
  └── owns 1 ──▶ Cart
                  │
                  ├── contains 0..* ──▶ CartItem
                  │                        │
                  │                        └── references 1 ──▶ Product
                  │
                  └── on Checkout ──▶ OrderSummary
                                          │
                                          └── lists applied ──▶ Discount[]
```

StockReservation is not a stored entity — it is derived from active Cart.items.
