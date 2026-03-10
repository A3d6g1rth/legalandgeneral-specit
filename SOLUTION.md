# Solution: Retail Shopping App

## Prerequisites

- Node.js ≥ 18
- npm ≥ 9
- For iOS: Xcode + iOS Simulator, or the [Expo Go](https://expo.dev/go) app on a physical device
- For Android: Android Studio + emulator, or Expo Go on a physical device

---

## How to Run the BFF

```bash
cd bff
npm install
npm run start:dev
```

The BFF starts on `http://localhost:3000`. Verify with:

```bash
curl http://localhost:3000/products
```

---

## How to Run the React Native App

```bash
cd app
npm install
npx expo start
```

Then press:
- `i` — open in iOS Simulator
- `a` — open in Android Emulator
- `w` — open in a web browser at `http://localhost:8081`
- Scan the QR code with Expo Go on a physical device

**On a physical device**, update `app/.env` so the app can reach the BFF on your local network:

```env
EXPO_PUBLIC_BFF_URL=http://<your-local-ip>:3000
```

Find your IP:
- macOS: `ipconfig getifaddr en0`
- Linux: `hostname -I | awk '{print $1}'`
- Windows: `ipconfig | findstr "IPv4"`

The default `.env` ships with `EXPO_PUBLIC_BFF_URL=http://localhost:3000`, which works for simulators/emulators running on the same machine as the BFF.

---

## How to Run the App in a Web Browser

No extra dependencies are needed — web support is already included.

```bash
cd app
npm install
npx expo start --web
```

Open `http://localhost:8081` in a browser.

**Cart session persistence on web**: The active Cart ID is saved to `sessionStorage` under the key `cart_id`. Refreshing the tab restores the cart automatically; closing the tab or completing checkout clears the session.

---

## How to Run the Tests

```bash
# BFF tests (Jest + ts-jest)
cd bff && npm test

# App tests (jest-expo)
cd app && npm test

# Both from the repo root
(cd bff && npm test) && (cd app && npm test)
```

---

## Assumptions

- **No authentication** — cart sessions are anonymous and ephemeral; any client can create a cart.
- **In-memory data only** — all state (products, carts, stock levels, discounts) lives in the BFF process. Everything resets on BFF restart.
- **Checkout is simulated** — no real payment provider is called; a successful checkout deducts stock and returns an order summary.
- **Cart inactivity timeout** — a cart expires after 2 minutes of inactivity (no mutations). The expiry cron runs every 30 seconds, so worst-case latency is 2.5 minutes.
- **Prices in pence** — all monetary values are stored and returned as integers (pence) to avoid floating-point errors. A companion `*Formatted` string (e.g. `"£1.60"`) is returned alongside for display.
- **Discounts stack** — all qualifying discounts apply simultaneously at checkout.
- **Client-side stock label derivation (feature 005)** — the product listing page derives each product's effective in-stock status as `(product.stockLevel - cartItemQty) > 0`, using the cart state already held by the `useCart` hook. This mirrors the approach used on the product detail page and requires no new API calls. The BFF `inStock` field remains the authoritative value at initial page load.

---

## Discount Types

The BFF seeds four promotional discounts at startup:

| Discount | Type | Rule |
|---|---|---|
| **Summer Sale** | Percentage | 10% off orders totalling £20.00 or more |
| **Coffee & Bread Bundle** | Bundle percentage | 15% off when cart contains both Sourdough Bread and Premium Ground Coffee |
| **Big Basket Reward** | Fixed amount | £5.00 off orders totalling £35.00 or more |
| **3-for-2 Chocolate** | Buy-X-get-Y | Buy 2 Dark Chocolate Bars, get a 3rd free |

All qualifying discounts are applied automatically at checkout and stack.

### Discount Engine

`DiscountService.evaluate()` applies each active rule as follows:

- **percentage**: if `subtotal ≥ minSpendPence`, saving = `floor(subtotal × percentageOff / 100)`
- **bundle-percentage**: if all `requiredProductIds` are in the cart, apply `percentageOff` to subtotal
- **fixed-amount**: if `subtotal ≥ minSpendPence`, saving = `amountOffPence`
- **buy-x-get-y**: `saving = floor(qty / (buyQty + getQty)) × getQty × unitPrice`

---

## Architecture Notes

**BFF**: NestJS with four domain modules — `ProductModule`, `CartModule`, `CheckoutModule`, `DiscountModule`. Cart expiry is managed by `CartExpiryService` via `@Cron('*/30 * * * * *')`.

**App**: Expo managed workflow with React Navigation (stack navigator). State is managed with React `useState` and a custom `useCart` hook. No global state library is used.

**Data seeded at startup**:
- 7 products (`SeedService.onModuleInit()`)
- 4 discounts (`DiscountService`)
- Stock levels reset to seed values on BFF restart
