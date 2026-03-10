# Research: Web Support for Shopping App

**Branch**: `002-web-support` | **Date**: 2026-03-08

## Decision 1: Web Delivery Mechanism

**Decision**: Enable web as a platform target in the existing Expo app by adding
`react-native-web` and running `expo start --web` (Metro bundler).

**Rationale**: The `app.json` already contains `"web": { "bundler": "metro" }`,
meaning Expo is pre-configured for web output. Adding `react-native-web` (the
React Native–to–browser translation layer) is the only mandatory new dependency
to make this work. No separate web project or code duplication is required.

**Alternatives considered**:
- Standalone React/Next.js app: rejected — duplicates all UI components and
  requires maintaining two codebases.
- Expo Router with file-based navigation: rejected — would require restructuring
  all four existing screens and is out of scope.

---

## Decision 2: Navigation Stack for Web

**Decision**: Replace `createNativeStackNavigator` (from `@react-navigation/native-stack`)
with `createStackNavigator` (from `@react-navigation/stack`) which is JavaScript-based
and fully compatible with web browsers.

**Rationale**: `@react-navigation/native-stack` relies on native iOS/Android navigation
primitives and has limited web support. `@react-navigation/stack` is the
JavaScript-based equivalent that works identically across iOS, Android, and web. The
API is identical for the four screens used (`ProductListing`, `ProductDetail`, `Cart`,
`Checkout`), so the migration is a near-drop-in replacement.

**New dependencies required**:
- `@react-navigation/stack` (compatible with React Navigation v6)
- `react-native-gesture-handler` (required by `@react-navigation/stack`;
  must be imported at the top of `App.tsx` before any navigation code)

**Alternatives considered**:
- Keep `@react-navigation/native-stack` with web polyfill: limited compatibility
  and not recommended by the React Navigation maintainers for web targets.
- Expo Router: rejected (see Decision 1).

---

## Decision 3: Cart ID Persistence Across Page Refresh

**Decision**: Introduce a `cartStorage.ts` utility that uses `window.sessionStorage`
on web and returns `null` on native platforms. The `useCart` hook reads the stored
Cart ID on mount (web only) and attempts to restore the session from the BFF.

**Rationale**: `window.sessionStorage` is natively available in all modern browsers
without any shim. It survives page refresh but is cleared when the tab closes,
matching the anonymous, session-scoped Cart model of the BFF. On native platforms
(iOS/Android), Cart ID is held only in React state (existing behaviour unchanged).

**Implementation details**:
- `cartStorage.ts` uses `Platform.OS === 'web'` to guard `sessionStorage` access,
  keeping the utility TypeScript-safe and tree-shakable on native builds.
- On mount (web), `useCart` reads the stored ID and calls `GET /carts/:cartId`.
  If the BFF returns 410 (Cart expired), the stored ID is cleared and the Customer
  is shown the expiry message.

**Alternatives considered**:
- `@react-native-async-storage/async-storage`: cross-platform but persists beyond
  the browser session (survives tab close), which is inconsistent with the BFF's
  in-memory model and the spec's anonymous session assumption.
- `localStorage`: survives tab close; rejected for the same reason.

---

## Decision 4: BFF Changes

**Decision**: No changes to the BFF are required.

**Rationale**: CORS is already enabled (`app.enableCors()` in `main.ts`). All
required API endpoints already exist and are consumed by the web app via the same
`bffClient.ts` used by the mobile app. The BFF URL is already configurable via
`EXPO_PUBLIC_BFF_URL`.

---

## Decision 5: Responsive Layout Strategy

**Decision**: Rely on `react-native-web`'s automatic translation of `StyleSheet`
styles to CSS. Add `maxWidth` constraints on the outermost container of each screen
to prevent excessively wide layouts on desktop.

**Rationale**: The existing screens use `StyleSheet.create` with `flex`-based
layouts, which map cleanly to Flexbox CSS via `react-native-web`. No custom CSS
or media query system is needed for the scope of this feature (basic desktop + mobile
browser usability at ≥1024px and ≥375px respectively).

**Alternatives considered**:
- Dedicated web layout components: over-engineered for four screens; rejected.
- `react-native-responsive-screen`: additional dependency with no benefit at this
  scope; rejected.

---

## Resolved Unknowns Summary

| Unknown | Resolution |
|---------|------------|
| Web bundler support | `"web": { "bundler": "metro" }` already in `app.json` |
| `native-stack` on web | Switch to `@react-navigation/stack` |
| Session persistence | `window.sessionStorage` via `cartStorage.ts` utility |
| BFF changes needed | None — CORS already enabled |
| `react-native-screens` web | Supported, no special setup |
| `react-native-safe-area-context` web | Supported, `SafeAreaProvider` already used |
| `sessionStorage` availability | Direct access; no shim required |
