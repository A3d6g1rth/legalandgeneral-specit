# Quickstart: Web Support

**Branch**: `002-web-support` | **Date**: 2026-03-08

## Prerequisites

- Node.js 18+ and npm installed
- BFF already running (see `specs/001-retail-shopping-app/quickstart.md`)

## Running the Web App

### 1. Install web dependencies (one-time)

```bash
cd app
npx expo install react-native-web
npm install @react-navigation/stack react-native-gesture-handler
```

### 2. Start the BFF (if not already running)

```bash
cd bff
npm install
npm run start:dev
# BFF available at http://localhost:3000
```

### 3. Configure BFF URL (optional)

The app defaults to `http://localhost:3000`. To override:

```bash
# app/.env (create if it doesn't exist)
EXPO_PUBLIC_BFF_URL=http://localhost:3000
```

### 4. Start the web app

```bash
cd app
npx expo start --web
# Opens in your default browser at http://localhost:8081
```

## Integration Scenarios

### Scenario 1: Browse products and add to Cart

1. Open `http://localhost:8081` in a browser
2. The product listing loads — verify all pre-seeded products are visible with
   name, price, and stock status
3. Click a product to see its detail page
4. Click "Add to Cart" — verify the Cart counter updates
5. Navigate to Cart — verify the CartItem, quantity, and running total are shown

### Scenario 2: Cart session survives page refresh

1. Add at least one product to the Cart
2. Note the running total
3. Refresh the browser page (F5 / Cmd+R)
4. Verify the Cart contents and running total are restored without re-adding items

### Scenario 3: Cart expiry on refresh

1. Add at least one product to the Cart
2. Wait 2 minutes without interacting with the Cart
3. Refresh the browser page
4. Verify the app displays the cart-expired message and a prompt to start a new session

### Scenario 4: Successful Checkout via browser

1. Add at least one in-stock product to the Cart
2. Navigate to Checkout and confirm
3. Verify the OrderSummary is shown with itemised products, applied Discounts
   (if qualifying), and the final total
4. Verify the Cart is cleared after Checkout

### Scenario 5: Checkout blocked — insufficient stock

1. Add a product to the Cart with a quantity equal to its full available stock
2. In a separate test (or by manually triggering another Cart), exhaust the
   remaining stock for that product
3. Attempt Checkout from the browser
4. Verify the error message identifies the specific out-of-stock product and the
   shortfall amount

### Scenario 6: Responsive layout

1. Open the app at `http://localhost:8081` in a desktop browser at ≥1024px width
2. Verify no horizontal scrollbar appears and all content is legible
3. Using browser DevTools, switch to a mobile viewport (e.g., iPhone SE — 375px wide)
4. Verify all actions (add to cart, view cart, checkout) are accessible without
   zooming

## Running Tests

```bash
cd app
npm test
```

All existing tests run unchanged. New tests for web-specific behaviour
(session storage, navigation on web) are included in the same suite.
