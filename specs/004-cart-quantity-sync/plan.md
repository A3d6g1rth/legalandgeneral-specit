# Implementation Plan: Cart Quantity Accumulation & Stock Sync

**Branch**: `004-cart-quantity-sync` | **Date**: 2026-03-09 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/004-cart-quantity-sync/spec.md`

## Summary

Three related bugs are present across the BFF `CartService.addItem` method and the React Native `ProductDetailScreen`. Bug 1 (replace vs accumulate) is a one-line logic error in the BFF. Bug 2 (stale available stock display) is a missing client-side derivation in the screen. Bug 3 (stepper beyond available stock) is a direct consequence of Bug 2 and is resolved by the same fix. All three are fixed with minimal, targeted changes following TDD.

## Technical Context

**Language/Version**: TypeScript 5.3 (strict mode) — BFF and app
**Primary Dependencies**: NestJS (BFF), React Native + React Navigation (app), Jest (tests)
**Storage**: In-memory only — `Map<string, T>` singletons
**Testing**: Jest + `@testing-library/react-native` (app), Jest (BFF)
**Target Platform**: NestJS server (BFF), React Native web + mobile (app)
**Project Type**: Mobile app + BFF API
**Performance Goals**: N/A (bug fixes, no new load paths)
**Constraints**: In-memory only; no DB; no auth; no new endpoints required
**Scale/Scope**: Single-user exercise; in-memory state

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Test-Driven Design | **PASS** | Each bug fix has failing tests written first — red confirmed before green |
| II. Ubiquitous Language | **PASS** | `CartItem`, `CartService`, `ProductView`, `StockLevel` used verbatim throughout |
| III. BFF-First API Design | **PASS** | No new endpoints; existing `POST /cart/:id/items` contract updated to document accumulation semantics |
| IV. Domain Invariant Enforcement | **PASS** | Stock gate validation (existingQty + requestedQty ≤ available) enforced in `CartService`, never in controller or UI |
| V. Scope Discipline & Simplicity | **PASS** | Three targeted one-area fixes; no new abstractions, no speculative changes |

## Project Structure

### Documentation (this feature)

```text
specs/004-cart-quantity-sync/
├── plan.md              ← this file
├── research.md          ← Phase 0 output
├── data-model.md        ← Phase 1 output
├── quickstart.md        ← Phase 1 output
├── contracts/
│   └── api.md           ← Phase 1 output
└── tasks.md             ← Phase 2 output (/speckit.tasks)
```

### Source Code (affected files)

```text
bff/
├── src/cart/cart.service.ts        ← Bug 1: addItem accumulation + validation fix
└── test/cart.service.spec.ts       ← Bug 1: new failing tests before fix

app/
├── src/screens/ProductDetailScreen.tsx   ← Bug 2+3: effectiveAvailableStock derivation
└── __tests__/ProductDetailScreen.test.tsx ← Bug 2+3: new failing tests before fix
```

**Structure Decision**: Existing two-project layout (bff/ + app/) unchanged. Changes are surgical, confined to one service file and one screen file, each with its corresponding test file.

## Complexity Tracking

No constitution violations. No complexity justification required.
