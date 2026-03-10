# Implementation Plan: Fix Stale Stock Labels on Product Listing

**Branch**: `005-fix-listing-stock` | **Date**: 2026-03-09 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/005-fix-listing-stock/spec.md`

## Summary

The product listing page (`ProductListingScreen`) uses `item.inStock` — a field computed by the BFF at fetch time — to render each product's stock badge. After the shopper adds all available units of a product to their cart in the same session, the badge remains "In Stock" because the cart state update does not trigger a re-evaluation. The fix derives `effectiveInStock` client-side as `product.stockLevel - cartItemQty > 0`, mirroring the approach already applied to `ProductDetailScreen` in feature 004.

## Technical Context

**Language/Version**: TypeScript 5.3 (strict mode) — app only
**Primary Dependencies**: React Native, `useCart` hook (already used on this screen)
**Storage**: In-memory only — no new state
**Testing**: Jest + `@testing-library/react-native`
**Target Platform**: React Native web + mobile
**Project Type**: Mobile app screen fix
**Performance Goals**: N/A (no new data fetching)
**Constraints**: Client-side only; no BFF changes; no new hooks or state
**Scale/Scope**: Single screen, single derived value

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Test-Driven Design | **PASS** | Failing test written first; confirmed RED before implementation |
| II. Ubiquitous Language | **PASS** | `ProductListingScreen`, `CartItem`, `StockLevel` match glossary |
| III. BFF-First API Design | **PASS** | No API changes; pure client-side derivation from existing `stockLevel` field |
| IV. Domain Invariant Enforcement | **PASS** | Display-only fix; no business logic changed; BFF remains authoritative |
| V. Scope Discipline & Simplicity | **PASS** | One derived value in one screen; no new abstractions |

## Project Structure

### Documentation (this feature)

```text
specs/005-fix-listing-stock/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
└── tasks.md             ← Phase 2 output (/speckit.tasks)
```

No `contracts/` directory needed — no API or interface changes.

### Source Code (affected files)

```text
app/
├── src/screens/ProductListingScreen.tsx      ← effectiveInStock derivation per product
└── __tests__/ProductListingScreen.test.tsx   ← new failing tests before fix
```

**Structure Decision**: Single-file change. The `useCart` hook is already imported and `cart` state is already available on this screen (for the header badge). The fix adds one derived computation per list item and replaces one JSX expression.

## Complexity Tracking

No constitution violations. No complexity justification required.
