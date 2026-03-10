# API Contract: Cart Management

**Service**: NestJS BFF
**Base URL**: `http://localhost:3000`
**Content-Type**: `application/json`

These endpoints support the Customer's cart management journey: creating a session,
adding/updating/removing CartItems, and viewing the Cart with running totals.

Every Cart mutation (POST/PATCH/DELETE on items) resets the CartInactivity timer.
The `cartId` is the session identifier; the React Native app persists it in local
state for the duration of the session.

---

## POST /carts

**Journey step**: Customer starts a shopping session.

**Description**: Creates a new empty Cart and returns its ID. The React Native app
stores this `cartId` and passes it to all subsequent cart operations.

### Request

No body required.

### Response — 201 Created

```json
{
  "cartId": "cart-550e8400-e29b-41d4-a716-446655440000",
  "items": [],
  "subtotalPence": 0,
  "subtotalFormatted": "£0.00",
  "appliedDiscounts": [],
  "totalPence": 0,
  "totalFormatted": "£0.00",
  "status": "active"
}
```

---

## GET /carts/:cartId

**Journey step**: Customer views their Cart contents.

**Description**: Returns the current Cart with all CartItems, running subtotal, applicable
Discounts (preview — same engine as Checkout), and discounted total.

### Request

| Parameter | Location | Type | Required |
|-----------|----------|------|----------|
| `cartId` | path | `string` | Yes |

### Response — 200 OK

```json
{
  "cartId": "cart-550e8400-e29b-41d4-a716-446655440000",
  "items": [
    {
      "productId": "prod-002",
      "productName": "Sourdough Bread 800g",
      "quantity": 2,
      "unitPricePence": 250,
      "unitPriceFormatted": "£2.50",
      "lineTotalPence": 500,
      "lineTotalFormatted": "£5.00",
      "availableStock": 28
    }
  ],
  "subtotalPence": 500,
  "subtotalFormatted": "£5.00",
  "appliedDiscounts": [],
  "totalPence": 500,
  "totalFormatted": "£5.00",
  "status": "active"
}
```

| Field | Type | Description |
|-------|------|-------------|
| `cartId` | `string` | Cart UUID |
| `items` | `CartItemView[]` | Current CartItems with product details |
| `items[].availableStock` | `number` | Current available stock for re-ordering |
| `subtotalPence` | `number` | Sum of all line totals before discounts |
| `appliedDiscounts` | `AppliedDiscount[]` | Preview of Discounts that would apply at Checkout |
| `totalPence` | `number` | Subtotal minus discount savings |
| `status` | `string` | `'active'` \| `'checked-out'` \| `'expired'` |

### Response — 404 Not Found

```json
{
  "statusCode": 404,
  "error": "NOT_FOUND",
  "message": "Cart cart-xxx not found"
}
```

### Response — 410 Gone (Cart expired)

```json
{
  "statusCode": 410,
  "error": "CART_EXPIRED",
  "message": "Cart cart-xxx has expired due to inactivity. Please start a new cart."
}
```

---

## POST /carts/:cartId/items

**Journey step**: Customer adds a Product to their Cart.

**Description**: Adds a CartItem to the Cart. If the Product is already in the Cart,
its quantity is replaced with the new value (idempotent — not additive). Placing the
CartItem reserves the specified quantity of stock immediately.

### Request

| Parameter | Location | Type | Required |
|-----------|----------|------|----------|
| `cartId` | path | `string` | Yes |

```json
{
  "productId": "prod-001",
  "quantity": 3
}
```

| Field | Type | Validation |
|-------|------|-----------|
| `productId` | `string` | Must be a valid Product ID |
| `quantity` | `number` | Integer ≥ 1; must not exceed `availableStock` |

### Response — 200 OK (returns updated Cart view)

Same shape as `GET /carts/:cartId` response.

### Response — 400 Bad Request (insufficient stock)

```json
{
  "statusCode": 400,
  "error": "INSUFFICIENT_STOCK",
  "message": "Only 2 units of Organic Whole Milk 2L are available",
  "productId": "prod-001",
  "availableStock": 2,
  "requestedQuantity": 3
}
```

### Response — 404 Not Found

```json
{
  "statusCode": 404,
  "error": "NOT_FOUND",
  "message": "Product prod-999 not found"
}
```

### Response — 409 Conflict (Cart not active)

```json
{
  "statusCode": 409,
  "error": "CART_NOT_ACTIVE",
  "message": "Cart cart-xxx is expired. Please start a new cart."
}
```

---

## PATCH /carts/:cartId/items/:productId

**Journey step**: Customer updates the quantity of a CartItem.

**Description**: Updates the quantity of an existing CartItem. The StockReservation is
adjusted accordingly. Sending `quantity: 0` removes the CartItem (equivalent to DELETE).

### Request

| Parameter | Location | Type | Required |
|-----------|----------|------|----------|
| `cartId` | path | `string` | Yes |
| `productId` | path | `string` | Yes |

```json
{
  "quantity": 5
}
```

| Field | Type | Validation |
|-------|------|-----------|
| `quantity` | `number` | Integer ≥ 0; 0 removes the CartItem |

### Response — 200 OK

Same shape as `GET /carts/:cartId` response.

### Response — 400 Bad Request (insufficient stock)

Same shape as POST /carts/:cartId/items 400 response.

### Response — 404 Not Found (Cart or CartItem)

```json
{
  "statusCode": 404,
  "error": "NOT_FOUND",
  "message": "CartItem for product prod-001 not found in cart cart-xxx"
}
```

---

## DELETE /carts/:cartId/items/:productId

**Journey step**: Customer removes a Product from their Cart.

**Description**: Removes the CartItem and releases its StockReservation.

### Request

| Parameter | Location | Type | Required |
|-----------|----------|------|----------|
| `cartId` | path | `string` | Yes |
| `productId` | path | `string` | Yes |

No body.

### Response — 200 OK

Same shape as `GET /carts/:cartId` response (with item removed).

### Response — 404 Not Found

Same shape as PATCH 404 response.
