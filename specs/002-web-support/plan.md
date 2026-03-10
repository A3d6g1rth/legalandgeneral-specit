# Implementation Plan: Web Support for Shopping App

**Branch**: `002-web-support` | **Date**: 2026-03-08 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/002-web-support/spec.md`

## Summary

Add browser support to the existing Expo/React Native shopping app by enabling the
web platform target (`expo start --web`). The BFF is unchanged. Changes are confined
to the `app/` codebase: replace the native stack navigator with the JS-based stack
navigator for web compatibility, add `react-native-web`, and introduce a thin
`cartStorage.ts` utility that persists the Cart ID in `sessionStorage` so the Cart
survives a browser page refresh.

## Technical Context

**Language/Version**: TypeScript 5.3 (strict mode) — existing project constraint
**Primary Dependencies**:
- `expo` ~52.0.0 (existing)
- `react-native-web` ~0.19.x (new — web translation layer)
- `@react-navigation/stack` ^6.x (new — web-compatible navigator)
- `react-native-gesture-handler` (new — required by `@react-navigation/stack`)
- All other existing dependencies unchanged

**Storage**: `window.sessionStorage` (web only, client-side) — Cart ID persistence
**Testing**: `jest-expo` ~52.0.0 (existing)
**Target Platform**: Web browser (added alongside existing iOS/Android targets)
**Project Type**: Mobile app with web platform target
**Performance Goals**: Standard browser app responsiveness; no latency targets beyond
BFF round-trip (BFF unchanged)
**Constraints**: Local development only; no deployment; BFF remains in-memory
**Scale/Scope**: Same as feature 001 — single developer, single browser tab per session

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Test-Driven Design | ✅ Pass | New behaviour (session restore, web navigation) must have failing tests written first. Existing test suite runs unchanged. |
| II. Ubiquitous Language | ✅ Pass | No new domain terms introduced. `Cart`, `CartItem`, `Product`, `Checkout`, etc. used verbatim in all new code. |
| III. BFF-First API Design | ✅ Pass | BFF unchanged. Web app consumes existing endpoints. No new endpoints added. |
| IV. Domain Invariant Enforcement | ✅ Pass | No business rules change. Stock gate, reservation release, Discount application remain in BFF service layer. |
| V. Scope Discipline & Simplicity | ✅ Pass | Only `app/` changes. No new BFF endpoints, no database, no deployment config, no authentication. |

**All gates pass. No Complexity Tracking entries required.**

**Post-design re-check**: No new violations introduced by Phase 1 design. `cartStorage.ts`
is a thin utility (< 20 lines); no abstraction layers added beyond what the requirement
demands.

## Project Structure

### Documentation (this feature)

```text
specs/002-web-support/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── api.md           # Phase 1 output (BFF contracts unchanged — reference only)
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created by /speckit.plan)
```

### Source Code Changes (repository root)

```text
app/
├── package.json                         # MODIFIED: add react-native-web,
│                                        #   @react-navigation/stack,
│                                        #   react-native-gesture-handler
├── App.tsx                              # MODIFIED: import gesture-handler at top
├── src/
│   ├── navigation/
│   │   └── AppNavigator.tsx             # MODIFIED: createNativeStackNavigator
│   │                                    #   → createStackNavigator
│   ├── storage/
│   │   └── cartStorage.ts              # NEW: sessionStorage utility (web only)
│   └── hooks/
│       └── useCart.ts                  # MODIFIED: on-mount restore from
│                                       #   cartStorage on web; persist cartId
│                                       #   on create/reset
└── __tests__/
    ├── cartStorage.test.ts             # NEW: unit tests for cartStorage utility
    └── useCart.web.test.ts             # NEW: web-specific cart restore scenarios
```

No changes to `bff/`.

**Structure Decision**: Single project modification (Option 1). All changes are
within the existing `app/` directory. No new top-level directories introduced.

## Complexity Tracking

> No constitution violations — table not required.
