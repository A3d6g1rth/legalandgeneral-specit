# API Contracts: Cart Quantity Accumulation & Stock Sync

**Feature**: 004-cart-quantity-sync | **Date**: 2026-03-09

Only one existing endpoint has its behaviour corrected. No new endpoints are added.

---

## POST /cart/:cartId/items — Add Item to Cart

**Behaviour change**: This endpoint now **accumulates** quantity for an existing product rather than replacing it.

### Request

```
POST /cart/:cartId/items
Content-Type: application/json

{
  "productId": "prod-001",
  "quantity": 3
}
```

| Field | Type | Constraint |
|-------|------|------------|
| `productId` | `string` | Must reference an existing product |
| `quantity` | `number` | Integer ≥ 1 |

### Success Response — 200 OK

Returns the updated `CartView`. The `CartItem` for the product will have `quantity = previousQuantity + requestedQuantity`.

```json
{
  "cartId": "cart-abc",
  "items": [
    {
      "productId": "prod-001",
      "productName": "Organic Whole Milk 2L",
      "quantity": 5,
      "unitPricePence": 160,
      "unitPriceFormatted": "£1.60",
      "lineTotalPence": 800,
      "lineTotalFormatted": "£8.00",
      "availableStock": 45
    }
  ],
  "subtotalPence": 800,
  "subtotalFormatted": "£8.00",
  "appliedDiscounts": [],
  "totalPence": 800,
  "totalFormatted": "£8.00",
  "status": "active"
}
```

*(Example: product had quantity 2 in cart; user added 3 more → quantity is now 5)*

### Error Responses

**400 Bad Request — INSUFFICIENT_STOCK** (corrected validation)

Triggered when `existingCartQuantity + requestedQuantity > availableStock` (previously only checked `requestedQuantity > availableStock`).

```json
{
  "statusCode": 400,
  "error": "INSUFFICIENT_STOCK",
  "message": "Only 7 units of Organic Whole Milk 2L are available",
  "productId": "prod-001",
  "availableStock": 7,
  "requestedQuantity": 3
}
```

Note: `availableStock` in the error is the stock available to THIS cart (stockLevel minus other active carts' reservations). `requestedQuantity` is the incoming amount, not the new total.

**404 Not Found** — cart or product not found (unchanged)

**410 Gone** — cart has expired (unchanged)

---

## GET /products and GET /products/:id — No Contract Changes

`stockLevel` and `availableStock` fields are already present in the `ProductView` response. No shape changes. `stockLevel` is relied upon by the client for the client-side effective stock derivation.
