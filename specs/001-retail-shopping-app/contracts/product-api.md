# API Contract: Product Catalogue

**Service**: NestJS BFF
**Base URL**: `http://localhost:3000` (configurable)
**Content-Type**: `application/json`

These endpoints serve the Customer's product discovery journey. They are read-only;
no endpoints for creating or updating Products are exposed (Constitution V — seed data only).

---

## GET /products

**Journey step**: Customer browses the ProductCatalogue.

**Description**: Returns all Products with their current StockLevel (reflecting any stock
decremented by prior Checkouts). The `availableStock` field reflects StockLevel minus
active StockReservations from all current Carts.

### Request

No parameters.

### Response — 200 OK

```json
{
  "products": [
    {
      "id": "prod-001",
      "name": "Organic Whole Milk 2L",
      "description": "Fresh organic whole milk from free-range cows",
      "price": 160,
      "priceFormatted": "£1.60",
      "stockLevel": 50,
      "availableStock": 48,
      "category": "dairy",
      "inStock": true
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `id` | `string` | Product UUID |
| `name` | `string` | Display name |
| `description` | `string` | Full description |
| `price` | `number` | Price in pence |
| `priceFormatted` | `string` | Human-readable price (e.g. "£1.60") |
| `stockLevel` | `number` | Committed stock (after prior checkouts) |
| `availableStock` | `number` | Stock available for new reservations |
| `category` | `string` | Product category |
| `inStock` | `boolean` | `availableStock > 0` |

---

## GET /products/:id

**Journey step**: Customer views full details for a specific Product.

**Description**: Returns full details for a single Product.

### Request

| Parameter | Location | Type | Required | Description |
|-----------|----------|------|----------|-------------|
| `id` | path | `string` | Yes | Product UUID |

### Response — 200 OK

```json
{
  "id": "prod-001",
  "name": "Organic Whole Milk 2L",
  "description": "Fresh organic whole milk from free-range cows",
  "price": 160,
  "priceFormatted": "£1.60",
  "stockLevel": 50,
  "availableStock": 48,
  "category": "dairy",
  "inStock": true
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

---

## GET /discounts

**Journey step**: Customer views available promotions (informational; not required for
Checkout — Discounts are applied automatically).

**Description**: Returns all active Discounts with human-readable descriptions.

### Request

No parameters.

### Response — 200 OK

```json
{
  "discounts": [
    {
      "id": "disc-001",
      "name": "Summer Sale",
      "description": "10% off your order when you spend £20.00 or more",
      "isActive": true
    },
    {
      "id": "disc-002",
      "name": "Coffee & Bread Bundle",
      "description": "Buy Premium Ground Coffee and Sourdough Bread together, get 15% off",
      "isActive": true
    },
    {
      "id": "disc-003",
      "name": "Big Basket Reward",
      "description": "£5.00 off when you spend £35.00 or more",
      "isActive": true
    },
    {
      "id": "disc-004",
      "name": "3-for-2 Chocolate",
      "description": "Buy 2 Dark Chocolate Bars, get a 3rd free",
      "isActive": true
    }
  ]
}
```
