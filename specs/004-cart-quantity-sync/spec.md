# Feature Specification: Cart Quantity Accumulation & Stock Sync

**Feature Branch**: `004-cart-quantity-sync`
**Created**: 2026-03-09
**Status**: Draft
**Input**: User description: "currently adding more quantities of the same product replaces the current quantity in the basket. The number of available stocks don't get updated after an addition to the cart, and counter is allowed to go up beyond what is available not reflecting the changes after the initial reservations. Create the specs for these use cases and fix them."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cart Quantity Accumulates on Repeat Adds (Priority: P1)

As a shopper, when I add a quantity of a product that is already in my cart, the quantity in the cart should increase by the amount I selected — not replace the existing quantity. If I have 2 units already in the cart and add 3 more, I should have 5 in total.

**Why this priority**: This is a correctness bug with direct user impact — shoppers lose items they thought they had added, leading to incorrect orders and loss of trust.

**Independent Test**: Can be fully tested by adding a product twice in separate add-to-cart actions and verifying the cart shows the combined quantity.

**Acceptance Scenarios**:

1. **Given** a product is already in the cart with quantity 2, **When** the user adds 3 more of the same product, **Then** the cart shows quantity 5 for that product.
2. **Given** a product is not in the cart, **When** the user adds 1 unit, **Then** the cart shows quantity 1 for that product (baseline behaviour unchanged).
3. **Given** a product is already in the cart with quantity 2, **When** the user adds 1 more, **Then** the total cart unit count increases by 1 (not reset to 1).

---

### User Story 2 - Available Stock Reflects Current Cart Reservations (Priority: P2)

As a shopper on the product detail page, after adding items to my cart, the available stock count shown should decrease to reflect the units I have already reserved. This prevents me from thinking there is more stock than is actually purchasable.

**Why this priority**: Stale stock counts cause user frustration and potential over-ordering. This is a data accuracy issue that misleads the user but does not corrupt the order — hence P2.

**Independent Test**: Can be fully tested by adding a product to the cart and then re-visiting or refreshing the product detail page to verify the available stock count has decreased accordingly.

**Acceptance Scenarios**:

1. **Given** a product has 10 available units and the cart contains 3 of that product, **When** the user views the product detail page, **Then** the available stock shown is 7.
2. **Given** a product has 5 available units and the cart contains 5 of that product, **When** the user views the product detail page, **Then** the product is shown as out of stock.
3. **Given** an active cart containing 2 units of a product, **When** the cart expires, **Then** the available stock count reverts to the original stock level (expiry already frees reservations — this must remain consistent).

---

### User Story 3 - Quantity Stepper Respects Updated Available Stock (Priority: P3)

As a shopper, the quantity stepper on the product detail page must not allow me to select more units than are currently available after accounting for what I have already reserved in my cart. If 3 units are already in my cart and only 10 exist, I should only be able to increment the stepper up to 7.

**Why this priority**: This is a UX guard that depends on US2 (accurate stock display) being correct. Without US2 fixed first, this story cannot be meaningfully tested.

**Independent Test**: Can be fully tested by adding some units of a product to the cart, then returning to the product detail page and verifying the increment button is disabled before reaching the original stock ceiling.

**Acceptance Scenarios**:

1. **Given** a product has 10 stock and 3 are already in the cart, **When** the user opens the product detail page, **Then** the stepper maximum is 7 (not 10).
2. **Given** the stepper is at the current available stock limit, **When** the user taps the increment button, **Then** the button is disabled and the quantity does not increase.
3. **Given** a product is fully reserved (available stock = 0) and is in the cart, **When** the user opens the product detail page, **Then** the stepper is disabled and "Add to Cart" is disabled (out of stock state).
4. **Given** a product has 10 stock and the user has 0 in the cart, **When** the user opens the product detail page, **Then** the stepper maximum remains 10 (no regression).

---

### Edge Cases

- What happens when a user adds the maximum available quantity, then returns to the product detail page and tries to add more? The stepper should be at maximum, increment disabled.
- What happens if two separate active carts both reserve units of the same product, reducing available stock below zero? The system should cap available stock at 0 and show out of stock.
- What happens when the cart is reset or expires mid-session? Available stock and stepper bounds should update to reflect the freed units.
- What happens when a user attempts to add 0 or a negative quantity? The system should reject such inputs and not modify the cart.
- What happens when an addItem request would exceed available stock (e.g. due to a race condition or direct API call)? The BFF rejects the request with an error and the UI displays the error message.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a user adds a product already present in their active cart, the system MUST increment the existing cart item's quantity by the selected amount rather than replacing it.
- **FR-002**: The available stock shown for a product MUST be calculated as the product's total stock minus the quantity of that product reserved in all active carts.
- **FR-003**: The product detail page MUST display available stock derived client-side as `product.stockLevel` minus the quantity of that product currently in the active cart — updated immediately whenever the cart state changes, with no additional network request required.
- **FR-004**: The quantity stepper on the product detail page MUST enforce a maximum equal to the current available stock (total stock minus cart reservations), not the raw stock level.
- **FR-005**: When available stock is 0 after reservations, the product MUST be displayed as out of stock and the "Add to Cart" button MUST be disabled.
- **FR-006**: The quantity stepper increment button MUST be disabled when the selected quantity equals the available stock limit.
- **FR-007**: The system MUST NOT allow a cart item quantity to be set to 0 or a negative number through any add or update operation.
- **FR-009**: The BFF MUST reject any addItem request where the resulting cart total for that product would exceed the current available stock, returning an error that the UI displays to the user.
- **FR-008**: When a cart expires or is reset, the available stock calculation MUST revert to exclude that cart's reservations.

### Key Entities

- **CartItem**: Represents a reserved product in a cart; has a product ID, quantity, and unit price. Multiple add operations on the same product MUST accumulate quantity rather than replace.
- **ProductView**: The enriched product object returned to the client; includes `availableStock` (total stock minus active cart reservations) and `inStock` (true when availableStock > 0).
- **Cart**: A collection of CartItems with a status (active, expired, checked-out). Only active carts contribute to stock reservation calculations.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Adding the same product to the cart multiple times always results in a cart item quantity equal to the sum of all selected amounts — no quantity loss occurs.
- **SC-002**: The available stock count shown on the product detail page correctly decreases by the cart-reserved quantity on every page load and cart update, with zero instances of stale stock data presented to the user.
- **SC-003**: The quantity stepper never allows a user to select more units than the current available stock; the increment button becomes disabled at the exact available stock limit.
- **SC-004**: All three fixes are covered by automated tests that fail before the fix and pass after, providing regression protection.

## Clarifications

### Session 2026-03-09

- Q: After a successful "Add to Cart", how should the product detail page update the available stock display? → A: Derive available stock client-side by subtracting the current cart item quantity for that product from the last-fetched `stockLevel` — no extra network call.
- Q: When an addItem request would push the cart total beyond available stock, what should the BFF do? → A: Reject the request with an error; the UI shows an error message to the user.

## Assumptions

- The BFF cart service already stores cart items with quantity; the bug is that `addItem` replaces rather than accumulates — the fix is in the `addItem` logic on the BFF.
- Available stock is derived client-side: `product.stockLevel` (fetched on page load from the BFF) minus the quantity of that product in the active cart (from the cart hook). No re-fetch is needed after add-to-cart; the cart hook's state update triggers a recalculation automatically.
- The quantity stepper maximum is driven by the `availableStock` field on the product; once FR-002/FR-003 are fixed, the stepper bound fix is a consequence (or a small additional guard in the UI).
- Cart expiry logic is already correct and frees reservations — no changes needed there.
