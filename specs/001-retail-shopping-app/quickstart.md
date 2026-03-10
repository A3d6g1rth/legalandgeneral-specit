# Quickstart: Retail Shopping App

**Branch**: `001-retail-shopping-app`

This guide describes how to get both the BFF and the React Native app running locally
from a clean clone. It is the source of truth for the `SOLUTION.md` run instructions.

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 20 LTS | https://nodejs.org |
| npm | 10+ | Bundled with Node.js |
| Expo Go app | latest | iOS App Store / Google Play (for physical device testing) |

No global Expo CLI install needed — commands use `npx expo` (bundled per-project).

No database, Docker, or cloud accounts required.

---

## Repository Structure

```
/
├── bff/          # NestJS Backend for Frontend
├── app/          # React Native (Expo) mobile client
└── SOLUTION.md   # Run instructions (mirrors this file)
```

---

## 1. Running the BFF

```bash
cd bff
npm install
npm run start:dev
```

The BFF starts on `http://localhost:3000` by default.

**Verify**: Open `http://localhost:3000/products` in a browser — you should see the
7 seeded products as JSON.

**Environment variables** (optional — defaults shown):

```bash
PORT=3000          # BFF HTTP port
```

No other environment variables are required.

---

## 2. Running the React Native App

```bash
cd app
npm install
```

**Configure BFF URL** (create `app/.env` if it does not exist):

```env
EXPO_PUBLIC_BFF_URL=http://localhost:3000
```

**Start the app**:

```bash
npx expo start
```

Then press:
- `i` — open in iOS Simulator (requires Xcode on macOS)
- `a` — open in Android Emulator (requires Android Studio)
- Scan QR code — open in Expo Go on a physical device

> **Note for physical devices**: Replace `localhost` with your machine's local IP
> address in `app/.env`:
>
> ```bash
> # macOS
> ipconfig getifaddr en0
> # Linux
> hostname -I | awk '{print $1}'
> # Windows
> ipconfig | findstr "IPv4"
> ```
>
> Example result: `EXPO_PUBLIC_BFF_URL=http://192.168.1.42:3000`

---

## 3. Running the Tests

### BFF tests

```bash
cd bff
npm run test
```

Runs all Jest unit and controller tests. Coverage report:

```bash
npm run test:cov
```

### App tests

```bash
cd app
npm run test
```

Runs all Jest + React Native Testing Library tests.

### Full test suite (both projects)

```bash
# From repository root
(cd bff && npm run test) && (cd app && npm run test)
```

All tests MUST pass with zero failures before submission.

---

## 4. Discount Types

The BFF seeds four promotional Discounts at startup:

| Discount | Type | Rule |
|----------|------|------|
| **Summer Sale** | Percentage | 10% off orders totalling £20.00 or more |
| **Coffee & Bread Bundle** | Bundle percentage | 15% off when Cart contains both Sourdough Bread and Premium Ground Coffee |
| **Big Basket Reward** | Fixed amount | £5.00 off orders totalling £35.00 or more |
| **3-for-2 Chocolate** | Buy-X-get-Y | Buy 2 Dark Chocolate Bars, get a 3rd free (saving = 1 unit price) |

Discounts **stack** — all qualifying Discounts are applied simultaneously at Checkout.
The Customer does not need to take any action; Discounts are evaluated automatically.

---

## 5. Data Persistence

All data is held in memory within the BFF process. No database is used.

- The **ProductCatalogue** (7 products) is seeded when the BFF starts.
- The **DiscountCatalogue** (4 discounts) is seeded when the BFF starts.
- **Cart state** is created and managed at runtime; Carts are lost when the BFF restarts.
- **StockLevels** change at runtime as Carts check out. Restarting the BFF resets all
  stock to seed values.

---

## 6. Architecture Notes

**BFF**: NestJS with four domain modules mirroring the domain glossary:
`ProductModule`, `CartModule`, `CheckoutModule`, `DiscountModule`. Each module owns
its service (business logic) and controller (HTTP adapter). In-memory state lives in
singleton services.

**Cart Expiry**: A `CartExpiryService` runs a cron job every 30 seconds. Any Cart
with `lastActiveAt` more than 120 seconds ago is marked `expired` and its stock
reservations are released. Worst-case expiry latency: 150 seconds (2.5 minutes).

**App**: Expo managed workflow with React Navigation (stack navigator). State management
uses React `useState` + a custom `useCart` hook. No global state library.

---

## 7. Assumptions

- No authentication or user accounts — Cart sessions are anonymous and ephemeral.
- Checkout does not connect to a payment provider — the transaction is simulated.
- Multiple Discounts stack (all qualifying Discounts applied simultaneously).
- The CartInactivity timer resets on add, update, and remove CartItem operations only
  (not on read operations).
- Prices are stored and returned in **pence** (integer) to avoid floating-point errors.
  The API also returns a `Formatted` string companion for each monetary value.
- Stock reserved by Cart A is not available to Cart B until Cart A's reservation is
  released (by inactivity, checkout, or CartItem removal).
