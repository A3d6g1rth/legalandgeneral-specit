# API Contracts: Web Support

**Branch**: `002-web-support` | **Date**: 2026-03-08

## Status: Unchanged

The BFF API contracts are **identical** to those defined for the mobile app
(`specs/001-retail-shopping-app/contracts/`). The web app consumes the same
endpoints with the same request/response shapes.

No new endpoints are added for web support.

---

## Summary of Consumed Endpoints

All endpoints are served by the NestJS BFF on `http://localhost:3000` (configurable
via `EXPO_PUBLIC_BFF_URL`).

| Method | Path | Consumer use |
|--------|------|-------------|
| `GET` | `/products` | Product listing screen — fetch all Products |
| `GET` | `/products/:id` | Product detail screen — fetch single Product |
| `GET` | `/discounts` | Discount listing (if shown on web) |
| `POST` | `/carts` | Create a new Cart; returns `CartView` with `cartId` |
| `GET` | `/carts/:cartId` | Restore Cart session on page refresh |
| `POST` | `/carts/:cartId/items` | Add CartItem to Cart |
| `PATCH` | `/carts/:cartId/items/:productId` | Update CartItem quantity |
| `DELETE` | `/carts/:cartId/items/:productId` | Remove CartItem from Cart |
| `POST` | `/carts/:cartId/checkout` | Initiate Checkout |

## Web-Specific Behaviour Notes

- **CORS**: Already enabled on the BFF (`app.enableCors()` in `main.ts`). No BFF
  changes needed.
- **Cart restoration** (`GET /carts/:cartId`): Called on app mount when a `cartId`
  is found in `sessionStorage`. If the Cart has expired, the BFF returns HTTP 410
  and the stored `cartId` is cleared.
- **Checkout failures** (`POST /carts/:cartId/checkout`): Returns HTTP 422 with a
  `CheckoutFailure` body for domain-level failures (insufficient stock). The web
  client handles this identically to the mobile client via `bffClient.checkout()`.

## Reference

See `specs/001-retail-shopping-app/contracts/` for the full request/response
schemas and HTTP status code catalogue.
