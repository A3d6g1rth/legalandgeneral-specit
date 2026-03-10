# Feature Specification: Fix Stale Stock Labels on Product Listing

**Feature Branch**: `005-fix-listing-stock`
**Created**: 2026-03-09
**Status**: Draft
**Input**: User description: "out of stock items still have in stock labels in the home page. write the specs for its fix"

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Stock Label Reflects Cart Reservations on Listing Page (Priority: P1)

As a shopper browsing the product listing page, after adding all available units of a product to my cart, that product's stock badge should update to show "Out of Stock" — not the stale "In Stock" label it was showing when the page first loaded.

**Why this priority**: This is a correctness bug that directly misleads the shopper. A product shown as "In Stock" when the shopper has already reserved all available units creates a confusing experience and inconsistency with the product detail page (which correctly shows "Out of Stock" after the 004 fix).

**Independent Test**: Can be fully tested by adding all available units of a product to the cart, navigating to or remaining on the product listing page, and verifying the stock badge shows "Out of Stock".

**Acceptance Scenarios**:

1. **Given** a product has 3 units and the cart contains all 3 of that product, **When** the shopper views the product listing page, **Then** the product's stock badge shows "Out of Stock" with the out-of-stock visual style.
2. **Given** a product has 5 units and the cart contains 2 of that product, **When** the shopper views the product listing page, **Then** the product's stock badge still shows "In Stock" (partial reservation does not trigger out-of-stock).
3. **Given** a product has 0 units (zero stockLevel), **When** the shopper views the product listing page, **Then** the product's stock badge shows "Out of Stock" (existing baseline behaviour unchanged).
4. **Given** the shopper has an empty cart, **When** the shopper views the product listing page, **Then** all products with stockLevel > 0 show "In Stock" (no regression).
5. **Given** a product's cart reservation is cleared (cart expires or item removed), **When** the shopper views the product listing page, **Then** the stock badge reverts to "In Stock" if stockLevel > 0.

---

### Edge Cases

- What happens when a product has stock reserved by a different cart (not the shopper's own cart)? The shopper's listing page should still reflect only their own cart's effect on the label — other carts' reservations are not visible client-side and the BFF-computed `inStock` field at load time accounts for them.
- What happens when `stockLevel` is not available on the product data? The listing page should fall back to `product.inStock` (the BFF-computed field) as a safe default.
- What happens when the product listing is refreshed via pull-to-refresh? The stock label should re-evaluate using the freshly fetched product data combined with current cart state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product listing page MUST derive each product's in-stock status by checking whether `product.stockLevel` minus the quantity of that product in the active cart is greater than zero, updating in real time as the cart changes.
- **FR-002**: A product MUST display the "Out of Stock" badge and visual style when the shopper's cart reservation reduces the effective available stock to zero or below.
- **FR-003**: A product MUST continue to display the "In Stock" badge when the shopper's cart reservation leaves at least one unit of effective available stock remaining.
- **FR-004**: The stock label correction MUST NOT require a page reload or navigation away — it MUST update reactively as the cart state changes during the same session.
- **FR-005**: The fix MUST NOT affect the stock label for products the shopper has not added to their cart — those labels continue to reflect the BFF-computed `inStock` value.

### Key Entities

- **ProductView (client)**: The product data shown in the listing; includes `stockLevel` (raw committed stock) and `inStock` (BFF-computed at fetch time, now supplemented by client-side cart-aware derivation).
- **Cart**: The shopper's active cart; its items provide the quantities needed to derive effective stock per product on the listing page.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: When a shopper adds all available units of a product to their cart, the product listing page shows "Out of Stock" for that product without any page reload — 100% of the time, with zero instances of a stale "In Stock" label.
- **SC-002**: No regression — products not in the shopper's cart display the same stock label they did before this fix.
- **SC-003**: The fix is covered by automated tests that fail before the fix and pass after, providing regression protection.

## Assumptions

- The `stockLevel` field is already present on the product data returned by the BFF and available on the listing page (confirmed by existing `Product` type).
- The `useCart` hook is already used on the listing page (for the cart header badge); its `cart` state is available to derive per-product effective stock without any new data fetching.
- The fix is purely client-side: `effectiveInStock = (product.stockLevel - cartItemQty) > 0` where `cartItemQty` comes from the active cart state.
- This mirrors the approach already applied to the product detail page in feature 004.
- The BFF `inStock` field remains correct for the initial page load (before any cart interactions in the session).
