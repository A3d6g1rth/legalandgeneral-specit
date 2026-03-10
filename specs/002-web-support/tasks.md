# Tasks: Web Support for Shopping App

**Input**: Design documents from `/specs/002-web-support/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**: Included — the project constitution (Principle I) mandates TDD:
failing tests MUST be written and confirmed failing before each implementation begins.

**Organization**: Tasks are grouped by user story to enable independent implementation
and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- All paths relative to repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install web dependencies and wire up required imports.

- [x] T001 Install web platform dependencies: run `npx expo install react-native-web` then `npm install @react-navigation/stack react-native-gesture-handler` in `app/`
- [x] T002 Add `import 'react-native-gesture-handler'` as the very first line of `app/App.tsx` (required by `@react-navigation/stack`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Replace the native-only navigator with the web-compatible JS stack
navigator. Required before any screen can be tested or rendered in a browser.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T003 Write failing test: verify that `AppNavigator` mounts without errors on a web-simulated environment in `app/__tests__/AppNavigator.web.test.tsx`
- [x] T004 Replace `createNativeStackNavigator` (from `@react-navigation/native-stack`) with `createStackNavigator` (from `@react-navigation/stack`) in `app/src/navigation/AppNavigator.tsx`, preserving all four screen registrations (`ProductListing`, `ProductDetail`, `Cart`, `Checkout`)

**Checkpoint**: `npx expo start --web` opens in browser with the product listing screen visible. T003 test now passes.

---

## Phase 3: User Story 1 — Browse Product Catalogue via Browser (Priority: P1) 🎯 MVP

**Goal**: A Customer can open the app in a browser and browse all products and
their details, with a usable desktop layout.

**Independent Test**: Navigate to `http://localhost:8081` in a browser; verify all
pre-seeded products are visible with name, price, and stock status. Click any
product and verify the detail view loads.

### Tests for User Story 1

> **NOTE**: Write these tests FIRST, confirm they FAIL before implementing.

- [x] T005 [P] [US1] Write failing test: `ProductListingScreen` renders a list of products on a web-simulated environment in `app/__tests__/ProductListingScreen.web.test.tsx`
- [x] T006 [P] [US1] Write failing test: `ProductDetailScreen` renders product name, price, description, and stock count on a web-simulated environment in `app/__tests__/ProductDetailScreen.web.test.tsx`

### Implementation for User Story 1

- [x] T007 [P] [US1] Add `maxWidth: 960, alignSelf: 'center', width: '100%'` container styles to `ProductListingScreen` in `app/src/screens/ProductListingScreen.tsx` to prevent over-wide desktop layout
- [x] T008 [P] [US1] Add `maxWidth: 960, alignSelf: 'center', width: '100%'` container styles to `ProductDetailScreen` in `app/src/screens/ProductDetailScreen.tsx`

**Checkpoint**: T005 and T006 pass. Product listing and detail screens render correctly in a desktop browser at ≥1024px without horizontal scrolling.

---

## Phase 4: User Story 2 — Manage Cart in Browser (Priority: P1)

**Goal**: A Customer can add products to a Cart, update/remove CartItems, see the
running total, and have their Cart session survive a page refresh.

**Independent Test**: Add a product to the Cart in a browser, refresh the page,
and verify the Cart contents and running total are restored.

### Tests for User Story 2

> **NOTE**: Write these tests FIRST, confirm they FAIL before implementing.

- [x] T009 [P] [US2] Write failing unit tests for `cartStorage` utility covering: `saveCartId` writes to `sessionStorage`, `loadCartId` reads from `sessionStorage`, `clearCartId` removes the key, and all operations are no-ops on non-web platforms — in `app/__tests__/cartStorage.test.ts`
- [x] T010 [P] [US2] Write failing tests for `useCart` web session restore: on mount with a stored `cartId`, calls `GET /carts/:cartId`; on 410 response, clears storage and sets `cartExpired: true`; on success, restores cart state — in `app/__tests__/useCart.web.test.ts`

### Implementation for User Story 2

- [x] T011 [US2] Create `app/src/storage/cartStorage.ts`: export `saveCartId(id: string)`, `loadCartId(): string | null`, `clearCartId()` — all guarded with `Platform.OS === 'web'` check using `window.sessionStorage` with key `'cart_id'` (depends on T009)
- [x] T012 [US2] Update `app/src/hooks/useCart.ts`: (a) call `saveCartId` after creating a Cart, (b) add `useEffect` on mount (web only) that reads `loadCartId()`, and if present calls `bffClient.getCart` to restore state — handling 410 via `handleError` which triggers `cartExpired` and calls `clearCartId` (depends on T010, T011)
- [x] T013 [P] [US2] Add `maxWidth: 960, alignSelf: 'center', width: '100%'` container styles to `CartScreen` in `app/src/screens/CartScreen.tsx`

**Checkpoint**: T009 and T010 pass. Adding items to Cart in a browser, refreshing the page, and returning to the Cart screen restores the same session.

---

## Phase 5: User Story 3 — Checkout via Browser (Priority: P1)

**Goal**: A Customer can complete or fail Checkout in a browser, see the
OrderSummary on success or item-specific errors on failure, and have cartStorage
cleared after Checkout.

**Independent Test**: Complete a Checkout from the browser; verify the OrderSummary
appears. Refresh after Checkout — verify no stale Cart is restored.

### Tests for User Story 3

> **NOTE**: Write these tests FIRST, confirm they FAIL before implementing.

- [x] T014 [P] [US3] Write failing test: successful `checkout()` in `useCart` calls `clearCartId()` after resetting cart state — add to `app/__tests__/useCart.web.test.ts`

### Implementation for User Story 3

- [x] T015 [US3] Update `resetCart` in `app/src/hooks/useCart.ts` to call `clearCartId()` so that Checkout success, Checkout failure reset, and manual reset all clear the stored Cart ID from `sessionStorage` (depends on T014, T011)
- [x] T016 [P] [US3] Add `maxWidth: 960, alignSelf: 'center', width: '100%'` container styles to `CheckoutScreen` in `app/src/screens/CheckoutScreen.tsx`

**Checkpoint**: T014 passes. Checkout succeeds in the browser, displays OrderSummary, and a subsequent page refresh does not restore the completed Cart.

---

## Phase 6: User Story 4 — Consistent Experience Across Platforms (Priority: P2)

**Goal**: All four screens work on the web platform with the same business rules
(stock reservation, Discounts, Checkout outcomes) as the mobile app.

**Independent Test**: Run the full test suite; all existing mobile tests plus all
new web tests pass without modification to BFF or domain logic.

### Tests for User Story 4

> **NOTE**: Write these tests FIRST, confirm they FAIL before implementing.

- [x] T017 [P] [US4] Write integration test verifying that web screens handle the `409`/`410` cart-expired response identically to the mobile path (cartExpired state set, prompt shown) — in `app/__tests__/cartExpiry.web.test.ts`

### Implementation for User Story 4

- [x] T018 [US4] Audit all four screens (`ProductListingScreen`, `ProductDetailScreen`, `CartScreen`, `CheckoutScreen`) for any `Platform.select` or inline styles that would clip content on a ≥375px mobile browser viewport; add `minWidth: 320` safe-minimum style where missing — in respective files under `app/src/screens/`

**Checkpoint**: T017 passes. All screens are functionally identical on web and mobile against the same BFF.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verify correctness, type safety, lint cleanliness, and documentation
across all changes made in Phases 1–6.

- [x] T019 Run full test suite in `app/` (`npm test`) and fix any failures
- [x] T020 [P] TypeScript strict-mode check: run `npx tsc --noEmit` in `app/` and resolve any errors introduced by new files
- [x] T021 [P] ESLint clean pass: run `npm run lint` in `app/` across all modified files; fix all warnings and errors
- [x] T022 Update `SOLUTION.md` with web setup steps: new dependencies to install, `npx expo start --web` command, and `EXPO_PUBLIC_BFF_URL` configuration note

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — **BLOCKS all user stories**
- **US1 (Phase 3)**: Depends on Phase 2 only — no dependency on other user stories
- **US2 (Phase 4)**: Depends on Phase 2 only — independent of US1
- **US3 (Phase 5)**: Depends on Phase 4 (shares `useCart.ts` and `cartStorage.ts`) — must follow US2
- **US4 (Phase 6)**: Depends on Phases 3, 4, 5 all complete
- **Polish (Phase 7)**: Depends on all user story phases complete

### User Story Dependencies

- **US1 (P1)**: After Foundational — no story dependencies
- **US2 (P1)**: After Foundational — no story dependencies (can run parallel with US1)
- **US3 (P1)**: After US2 — shares `useCart.ts` and `cartStorage.ts`
- **US4 (P2)**: After US1 + US2 + US3

### Within Each User Story

- Tests MUST be written and **confirmed failing** before implementation begins
- `cartStorage.ts` (T011) before `useCart.ts` update (T012) — dependency
- `cartStorage.ts` (T011) before `useCart.ts` checkout update (T015) — dependency
- Screen layout tasks marked [P] can run in parallel with each other

### Parallel Opportunities

- T005 and T006 (US1 screen tests) can run in parallel
- T007 and T008 (US1 screen layout) can run in parallel
- T009 and T010 (US2 tests) can run in parallel
- T013 (CartScreen layout) can run in parallel with T011/T012
- T016 (CheckoutScreen layout) can run in parallel with T015
- T020 (tsc) and T021 (lint) can run in parallel

---

## Parallel Example: User Story 2

```bash
# Write both tests for User Story 2 in parallel (different files):
Task T009: "Write failing unit tests for cartStorage in app/__tests__/cartStorage.test.ts"
Task T010: "Write failing tests for useCart web restore in app/__tests__/useCart.web.test.ts"

# After T011 completes (cartStorage.ts created), run in parallel:
Task T012: "Update useCart.ts for session restore in app/src/hooks/useCart.ts"
Task T013: "Add desktop layout to CartScreen in app/src/screens/CartScreen.tsx"
```

---

## Implementation Strategy

### MVP First (User Stories 1–3, single developer)

1. Complete Phase 1: Setup — install packages
2. Complete Phase 2: Foundational — navigator switch, web boots
3. Complete Phase 3: US1 — product browsing works in browser (**first demo point**)
4. Complete Phase 4: US2 — cart management + session persistence
5. Complete Phase 5: US3 — checkout works in browser (**functional MVP**)
6. **STOP and VALIDATE**: Run all tests, test all quickstart.md scenarios manually
7. Complete Phase 6: US4 + Phase 7: Polish before submission

### Incremental Delivery

1. Phases 1–2 → App boots in browser (no functionality yet)
2. Phase 3 → Customers can browse products on web
3. Phase 4 → Customers can manage a cart on web (session survives refresh)
4. Phase 5 → Customers can checkout on web (complete journey)
5. Phases 6–7 → Platform parity verified, code clean, docs updated

---

## Notes

- [P] tasks operate on different files — safe to run in parallel
- [Story] labels map directly to user stories in `spec.md`
- Each user story phase is independently completable and testable
- TDD is mandatory per constitution Principle I — never skip the failing-test step
- Screen layout changes (maxWidth container) are additive and do not break existing mobile rendering
- `cartStorage.ts` is guarded with `Platform.OS === 'web'` — safe to call on native (no-ops)
- Commit after each logical group (e.g., after each phase checkpoint)
