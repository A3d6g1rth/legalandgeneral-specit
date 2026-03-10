# API Contract: Checkout

**Service**: NestJS BFF
**Base URL**: `http://localhost:3000`
**Content-Type**: `application/json`

The Checkout endpoint is the terminal action of the shopping journey. It evaluates
stock availability, applies all qualifying Discounts automatically, commits the
purchase (or rejects it with clear feedback), and releases all StockReservations
for the Cart regardless of outcome.

---

## POST /carts/:cartId/checkout

**Journey step**: Customer initiates Checkout.

**Description**: Attempts to purchase all CartItems in the specified Cart.

**Processing order (enforced in CheckoutService)**:
1. Validate Cart is `active` and non-empty.
2. For each CartItem, compute available stock (StockLevel minus OTHER Carts' reservations).
3. If any CartItem's quantity exceeds available stock → return `INSUFFICIENT_STOCK` failure.
4. Evaluate all active Discounts via DiscountEngine → compute savings.
5. Decrement each Product's StockLevel by purchased quantity.
6. Set Cart status to `'checked-out'`.
7. Release all StockReservations for this Cart (by status change — reservations are
   derived from active Cart items; once Cart is checked-out, they no longer count).
8. Return `OrderSummary`.

**On any failure**: Release all StockReservations (Cart status → `'checked-out'` or
`'expired'` depending on failure type), return error shape.

### Request

| Parameter | Location | Type | Required |
|-----------|----------|------|----------|
| `cartId` | path | `string` | Yes |

No body required.

### Response — 200 OK (Checkout successful)

```json
{
  "result": "SUCCESS",
  "order": {
    "orderId": "ord-7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "cartId": "cart-550e8400-e29b-41d4-a716-446655440000",
    "items": [
      {
        "productId": "prod-002",
        "productName": "Sourdough Bread 800g",
        "quantity": 2,
        "unitPricePence": 250,
        "unitPriceFormatted": "£2.50",
        "lineTotalPence": 500,
        "lineTotalFormatted": "£5.00"
      },
      {
        "productId": "prod-005",
        "productName": "Premium Ground Coffee 250g",
        "quantity": 1,
        "unitPricePence": 750,
        "unitPriceFormatted": "£7.50",
        "lineTotalPence": 750,
        "lineTotalFormatted": "£7.50"
      }
    ],
    "subtotalPence": 1250,
    "subtotalFormatted": "£12.50",
    "appliedDiscounts": [
      {
        "discountId": "disc-002",
        "discountName": "Coffee & Bread Bundle",
        "savingPence": 188,
        "savingFormatted": "£1.88"
      }
    ],
    "totalSavingsPence": 188,
    "totalSavingsFormatted": "£1.88",
    "totalPence": 1062,
    "totalFormatted": "£10.62",
    "checkedOutAt": "2026-03-08T14:30:00.000Z"
  }
}
```

| Field | Type | Description |
|-------|------|-------------|
| `result` | `"SUCCESS"` | Discriminator |
| `order.orderId` | `string` | UUID for this order |
| `order.cartId` | `string` | The Cart that was checked out |
| `order.items` | `OrderLineItem[]` | Itemised purchase list |
| `order.subtotalPence` | `number` | Sum before discounts |
| `order.appliedDiscounts` | `AppliedDiscount[]` | All Discounts applied; empty if none |
| `order.totalSavingsPence` | `number` | Sum of all discount savings |
| `order.totalPence` | `number` | Final amount (subtotal − savings) |
| `order.checkedOutAt` | `string` | ISO 8601 timestamp |

---

### Response — 422 Unprocessable Entity (Insufficient stock)

Returned when one or more CartItems cannot be fulfilled due to insufficient stock.
StockReservations for this Cart are released. The Cart is marked `'checked-out'`
(it cannot be retried — Customer must start a new Cart).

```json
{
  "result": "FAILURE",
  "reason": "INSUFFICIENT_STOCK",
  "message": "Checkout failed: some items are no longer available in the requested quantities.",
  "insufficientItems": [
    {
      "productId": "prod-001",
      "productName": "Organic Whole Milk 2L",
      "requestedQuantity": 5,
      "availableQuantity": 2
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `result` | `"FAILURE"` | Discriminator |
| `reason` | `"INSUFFICIENT_STOCK"` | Machine-readable failure reason |
| `message` | `string` | Human-readable summary |
| `insufficientItems` | `InsufficientItem[]` | Per-product detail |
| `insufficientItems[].requestedQuantity` | `number` | What the Customer wanted |
| `insufficientItems[].availableQuantity` | `number` | What is actually available |

---

### Response — 400 Bad Request (Empty Cart)

```json
{
  "statusCode": 400,
  "error": "EMPTY_CART",
  "message": "Cannot checkout an empty cart."
}
```

### Response — 409 Conflict (Cart not active)

```json
{
  "statusCode": 409,
  "error": "CART_NOT_ACTIVE",
  "message": "Cart cart-xxx has already been checked out or has expired."
}
```

### Response — 404 Not Found

```json
{
  "statusCode": 404,
  "error": "NOT_FOUND",
  "message": "Cart cart-xxx not found."
}
```

---

## Error Response Shape (all endpoints)

All error responses share this envelope for non-domain errors:

```json
{
  "statusCode": 400,
  "error": "ERROR_CODE",
  "message": "Human-readable description of the error"
}
```

HTTP status codes used:

| Code | Meaning |
|------|---------|
| 200 | OK — request succeeded |
| 201 | Created — resource created |
| 400 | Bad Request — invalid input or business rule violation |
| 404 | Not Found — resource does not exist |
| 409 | Conflict — state precondition not met |
| 410 | Gone — Cart expired |
| 422 | Unprocessable Entity — domain logic failure (insufficient stock at checkout) |
| 500 | Internal Server Error — unexpected error (should not occur in normal flow) |
