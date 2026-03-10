# API Contract Changes: Cart UX Improvements

**Branch**: `003-cart-ux-improvements` | **Date**: 2026-03-08

Only endpoints whose response shape changes are documented here. All other existing endpoints are unchanged.

---

## Modified: GET /products

Returns all products enriched with applicable promotion data.

**Response** `200 OK`
```json
[
  {
    "id": "prod-006",
    "name": "Dark Chocolate Bar 100g",
    "description": "Rich, intense dark chocolate bar made from 70% cacao.",
    "priceFormatted": "£2.00",
    "pricePence": 200,
    "stockLevel": 40,
    "availableStock": 40,
    "category": "confectionery",
    "inStock": true,
    "applicablePromotions": [
      {
        "id": "disc-004",
        "name": "3-for-2 Chocolate",
        "description": "Buy 2, get 1 free"
      }
    ]
  },
  {
    "id": "prod-002",
    "name": "Sourdough Bread 800g",
    "description": "Traditional sourdough loaf, slow-fermented for 24 hours.",
    "priceFormatted": "£2.50",
    "pricePence": 250,
    "stockLevel": 30,
    "availableStock": 30,
    "category": "bakery",
    "inStock": true,
    "applicablePromotions": [
      {
        "id": "disc-002",
        "name": "Coffee & Bread Bundle",
        "description": "Add a coffee and bread together for 15% off both"
      }
    ]
  },
  {
    "id": "prod-001",
    "name": "Organic Whole Milk 2L",
    "description": "...",
    "priceFormatted": "£1.60",
    "pricePence": 160,
    "stockLevel": 50,
    "availableStock": 50,
    "category": "dairy",
    "inStock": true,
    "applicablePromotions": []
  }
]
```

**Change from previous**: Added `applicablePromotions: PromotionSummary[]` field to every product in the array.

---

## Modified: GET /products/:id

Returns a single product enriched with applicable promotion data.

**Response** `200 OK`
```json
{
  "id": "prod-005",
  "name": "Premium Ground Coffee 250g",
  "description": "Single-origin Arabica coffee, medium roast.",
  "priceFormatted": "£7.50",
  "pricePence": 750,
  "stockLevel": 15,
  "availableStock": 15,
  "category": "coffee",
  "inStock": true,
  "applicablePromotions": [
    {
      "id": "disc-002",
      "name": "Coffee & Bread Bundle",
      "description": "Add a coffee and bread together for 15% off both"
    }
  ]
}
```

**Change from previous**: Added `applicablePromotions: PromotionSummary[]` field.

---

## Unchanged: POST /carts/:cartId/items

Already accepts `quantity` in request body. No contract change needed.

**Request body**:
```json
{
  "productId": "prod-006",
  "quantity": 3
}
```

The BFF already validates quantity against available stock and adds the full quantity in one operation (FR-003). The app was simply not exposing the quantity selector to users — a UI-only fix.

---

## TypeScript Types (BFF)

```typescript
// New type — add to bff/src/types/domain.ts
interface PromotionSummary {
  id: string;
  name: string;
  description: string;
}

// Modified ProductView — add field to bff/src/types/domain.ts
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
  applicablePromotions: PromotionSummary[];  // NEW
}
```

## TypeScript Types (App)

```typescript
// New type — add to app/src/types/domain.ts
interface PromotionSummary {
  id: string;
  name: string;
  description: string;
}

// Modified Product — add field to app/src/types/domain.ts
interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  priceFormatted: string;
  stockLevel: number;
  availableStock: number;
  category: string;
  inStock: boolean;
  applicablePromotions: PromotionSummary[];  // NEW
}
```
