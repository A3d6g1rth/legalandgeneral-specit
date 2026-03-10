# Quickstart & Integration Scenarios: Cart UX Improvements

**Branch**: `003-cart-ux-improvements` | **Date**: 2026-03-08

---

## Prerequisites

1. BFF running on port 3000: `cd bff && npm run start:dev`
2. App running: `cd app && npm start` (Expo)
3. All tests passing: `cd bff && npm test` and `cd app && npm test`

---

## Integration Scenario 1: Add Multiple Units in One Action (US1)

**Setup**: Fresh BFF start (no active carts).

**Steps**:
1. Open the app → Product Listing
2. Tap "Dark Chocolate Bar 100g"
3. On the Product Detail screen, confirm the quantity selector shows "1" by default
4. Tap "+" three times → quantity shows "4" (but wait — availableStock is 40, so this is fine)
   - Actually tap "+" twice → quantity shows "3"
5. Tap "Add to Cart"
6. Navigate to Cart (via the persistent cart header button)
7. Confirm: CartItem shows quantity=3, line total=£6.00 (3 × £2.00)

**Expected BFF call**: `POST /carts/{cartId}/items` with `{"productId": "prod-006", "quantity": 3}`
**Expected CartView**: `items: [{productId: "prod-006", quantity: 3, lineTotalFormatted: "£6.00"}]`

---

## Integration Scenario 2: Cumulative Add (US1, FR-004)

**Setup**: Cart already contains 2 Dark Chocolate Bars.

**Steps**:
1. Navigate to "Dark Chocolate Bar 100g" Product Detail
2. Set quantity to 2 using stepper
3. Tap "Add to Cart"
4. Navigate to Cart
5. Confirm: CartItem shows quantity=4 (2 previous + 2 added), line total=£8.00

**Expected BFF call**: `POST /carts/{cartId}/items` with `{"productId": "prod-006", "quantity": 2}`
**Expected CartView**: `items: [{productId: "prod-006", quantity: 4, lineTotalFormatted: "£8.00"}]`

---

## Integration Scenario 3: Stock Upper Bound (US1, FR-001)

**Setup**: Fresh BFF start. Organic Whole Milk has 50 stock.

**Steps**:
1. Navigate to "Organic Whole Milk 2L" Product Detail
2. Tap "+" repeatedly until the quantity no longer increments
3. Confirm the quantity stops at 50 (availableStock) — the "+" button is disabled at max
4. Tap "Add to Cart" with quantity=50
5. Navigate to Cart → confirm line total=£80.00 (50 × £1.60)

---

## Integration Scenario 4: Out-of-Stock Product (US1, FR-005)

**Setup**: Manually set a product's stock to 0 via BFF restart with modified seed, OR use an existing in-stock product and exhaust its stock via cart operations.

**Steps**:
1. Navigate to any out-of-stock product
2. Confirm: Quantity stepper shows "1" but both "−" and "+" buttons are disabled
3. Confirm: "Add to Cart" button is disabled

---

## Integration Scenario 5: Persistent Cart Button (US2)

**Setup**: Cart containing at least 1 item.

**Steps**:
1. Navigate to Product Listing → confirm cart icon in header shows badge with total unit count
2. Wait 30 seconds (no action) → confirm cart button is still visible
3. Navigate to any Product Detail → confirm cart icon still visible in header
4. Tap cart icon → confirm navigation to Cart screen

---

## Integration Scenario 6: Cart Badge Updates Immediately (US2, SC-003)

**Setup**: Empty cart (badge shows "0" or no badge).

**Steps**:
1. On Product Detail, set quantity to 3, tap "Add to Cart"
2. Without navigating away, observe the cart badge in the header
3. Confirm badge updates to "3" immediately after the add completes (no navigation required)

---

## Integration Scenario 7: Promotion Badges on Listing (US3, FR-008)

**Setup**: Fresh BFF start.

**Steps**:
1. Navigate to Product Listing
2. Confirm "Dark Chocolate Bar 100g" shows a promotion badge/label
3. Confirm "Premium Ground Coffee 250g" shows a promotion badge/label
4. Confirm "Sourdough Bread 800g" shows a promotion badge/label
5. Confirm "Organic Whole Milk 2L", "Free-Range Eggs", "Olive Oil", "Sparkling Water" show NO promotion badge

---

## Integration Scenario 8: Promotion Details on Product Detail (US3, FR-009)

**Setup**: Fresh BFF start.

**Steps**:
1. Navigate to "Dark Chocolate Bar 100g" Product Detail
2. Confirm "3-for-2 Chocolate" promotion name is displayed
3. Confirm qualifying condition "Buy 2, get 1 free" is displayed
4. Navigate to "Premium Ground Coffee 250g" Product Detail
5. Confirm "Coffee & Bread Bundle" promotion is displayed with its description

---

## Integration Scenario 9: Discount Applied at Checkout (US3, SC-005)

**Setup**: Fresh BFF start.

**Steps**:
1. Add 3 × Dark Chocolate Bar (or add 2 then add 1 more) → Cart shows 3 units
2. Cart total before discount: 3 × £2.00 = £6.00
3. Navigate to Checkout → Confirm checkout
4. Order Summary shows:
   - Line item: Dark Chocolate Bar × 3 = £6.00
   - Discount: "3-for-2 Chocolate" saving: −£2.00 (1 free unit)
   - Total: £4.00

---

## Integration Scenario 10: Both Promotions Stack (US3, FR-011)

**Setup**: Fresh BFF start.

**Steps**:
1. Add 3 × Dark Chocolate Bar (qualifies for 3-for-2)
2. Add 1 × Premium Ground Coffee (qualifies for Coffee & Bread Bundle if bread added)
3. Add 1 × Sourdough Bread (completes bundle)
4. Navigate to Checkout → Confirm checkout
5. Order Summary shows two separate discount line items:
   - "3-for-2 Chocolate": −£2.00
   - "Coffee & Bread Bundle": −£1.50 (15% off £10.00 coffee+bread total)
6. Confirm both discounts are shown and total is subtotal minus both savings

---

## Running Tests

```bash
# BFF tests (from /bff directory)
npm test

# App tests (from /app directory)
npm test
```

Key test files for this feature:
- `bff/__tests__/discount.service.spec.ts` — getApplicableDiscountsForProduct()
- `bff/__tests__/product.service.spec.ts` — ProductView includes applicablePromotions
- `app/__tests__/ProductDetailScreen.test.tsx` — quantity stepper, header button
- `app/__tests__/ProductListingScreen.test.tsx` — promotion badges, header button
