# legalandgeneral Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-03-08

## Active Technologies
- TypeScript 5.3 (strict mode) — both BFF and mobile app (001-retail-shopping-app)
- In-memory only — TypeScript `Map<string, T>` singletons in NestJS services (001-retail-shopping-app)
- TypeScript 5.3 (strict mode) — existing project constraint (002-web-support)
- `window.sessionStorage` (web only, client-side) — Cart ID persistence (002-web-support)
- TypeScript 5.3 (strict mode) — BFF and app (003-cart-ux-improvements)
- In-memory only (`Map<string, T>` singletons) — unchanged (003-cart-ux-improvements)
- TypeScript 5.3 (strict mode) — BFF and app + NestJS (BFF), React Native + React Navigation (app), Jest (tests) (004-cart-quantity-sync)
- In-memory only — `Map<string, T>` singletons (004-cart-quantity-sync)
- TypeScript 5.3 (strict mode) — app only + React Native, `useCart` hook (already used on this screen) (005-fix-listing-stock)
- In-memory only — no new state (005-fix-listing-stock)

- (001-retail-shopping-app)

## Project Structure

```text
src/
tests/
```

## Commands

# Add commands for 

## Code Style

: Follow standard conventions

## Recent Changes
- 005-fix-listing-stock: Added TypeScript 5.3 (strict mode) — app only + React Native, `useCart` hook (already used on this screen)
- 004-cart-quantity-sync: Added TypeScript 5.3 (strict mode) — BFF and app + NestJS (BFF), React Native + React Navigation (app), Jest (tests)
- 003-cart-ux-improvements: Added TypeScript 5.3 (strict mode) — BFF and app


<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
