# Data Model: Web Support

**Branch**: `002-web-support` | **Date**: 2026-03-08

## Overview

This feature introduces **no new domain entities**. All domain types (Product,
Cart, CartItem, Discount, OrderSummary, etc.) are unchanged and shared between
the mobile and web platforms via `app/src/types/domain.ts` and `bff/src/types/domain.ts`.

The only new data concern is **client-side Cart ID storage** specific to the web
platform, described below.

---

## New: CartStorage (Web-Only Client-Side Utility)

This is not a backend entity but a client-side storage contract used by the web
platform to persist the Cart ID across page refreshes.

**Storage key**: `cart_id` in `window.sessionStorage`
**Value type**: `string` (UUID — the `cartId` from `CartView`)
**Scope**: Single browser tab session (cleared on tab close)
**Platform**: Web only (`Platform.OS === 'web'` guard)

### Lifecycle

| Event | Action |
|-------|--------|
| New Cart created | Write `cartId` to `sessionStorage['cart_id']` |
| App mounts (web) | Read `sessionStorage['cart_id']`; if present, call `GET /carts/:id` to restore |
| Cart expires (410 response) | Remove `sessionStorage['cart_id']`; show expiry message |
| Successful Checkout | Remove `sessionStorage['cart_id']`; clear Cart state |
| `resetCart()` called | Remove `sessionStorage['cart_id']`; clear Cart state |
| Tab closed | `sessionStorage` cleared automatically by browser |

### Validation Rules

- If the stored `cartId` returns a 410 from the BFF, the stored value is discarded
  and the Customer starts a fresh Cart session.
- If the stored `cartId` returns any other error (network failure, 500, etc.), the
  error is shown and the Customer can retry; the stored value is retained.

---

## Existing Domain Entities (Unchanged)

All entities below are defined in `app/src/types/domain.ts` (client view types)
and `bff/src/types/domain.ts` (server types). No modifications to these types are
required for web support.

### Product
| Field | Type | Notes |
|-------|------|-------|
| `id` | `string` (UUID) | Stable identifier |
| `name` | `string` | Display name |
| `description` | `string` | Full product description |
| `price` | `number` (pence) | Integer; do not display raw — use `priceFormatted` |
| `priceFormatted` | `string` | Pre-formatted: `£X.XX` |
| `stockLevel` | `number` | Committed stock (decremented on Checkout) |
| `availableStock` | `number` | `stockLevel` minus active StockReservations |
| `category` | `string` | e.g., `'dairy'`, `'bakery'` |
| `inStock` | `boolean` | `availableStock > 0` |

### CartView (BFF response shape)
| Field | Type | Notes |
|-------|------|-------|
| `cartId` | `string` | Persisted to `sessionStorage` on web |
| `items` | `CartItemView[]` | Current items in Cart |
| `subtotalPence` | `number` | Before Discounts |
| `subtotalFormatted` | `string` | Pre-formatted |
| `appliedDiscounts` | `AppliedDiscount[]` | Auto-applied Discounts |
| `totalPence` | `number` | After Discounts |
| `totalFormatted` | `string` | Pre-formatted |
| `status` | `string` | `'active'` \| `'checked-out'` \| `'expired'` |

### OrderSummary (Checkout success response)
| Field | Type | Notes |
|-------|------|-------|
| `orderId` | `string` | Unique order identifier |
| `cartId` | `string` | Source Cart |
| `items` | `OrderLineItem[]` | Purchased items |
| `subtotalPence` | `number` | Pre-discount total |
| `appliedDiscounts` | `AppliedDiscount[]` | All applied Discounts |
| `totalSavingsPence` | `number` | Total saved |
| `totalPence` | `number` | Final amount paid |
| `totalFormatted` | `string` | Pre-formatted |
| `checkedOutAt` | `string` | ISO 8601 timestamp |

### CheckoutFailure (Checkout failure response — HTTP 422)
| Field | Type | Notes |
|-------|------|-------|
| `result` | `'FAILURE'` | Discriminant |
| `reason` | `'INSUFFICIENT_STOCK'` | Always this value for stock failures |
| `insufficientItems` | `InsufficientItem[]` | Item-specific failure details |

### InsufficientItem
| Field | Type | Notes |
|-------|------|-------|
| `productId` | `string` | Identifies the blocked Product |
| `productName` | `string` | Human-readable name for error display |
| `requestedQuantity` | `number` | What the Customer requested |
| `availableQuantity` | `number` | What was actually available |
