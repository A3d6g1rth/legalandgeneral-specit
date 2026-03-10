# Feature Specification: Cart UX Improvements

**Feature Branch**: `003-cart-ux-improvements`
**Created**: 2026-03-08
**Status**: Draft
**Input**: User description: "right now only 1 product can be added to basket, ui not allowing multiple choices. even if add to basket button is used multiple it still only adds 1 from each product. Multiple quantity adding should be possible. There is no always visible 'go to basket' button, one only showing up a few seconds and disappearing right after. There are no examples of discounts that can be checked in any of the products. spec all of these use cases."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Select Multiple Quantities Before Adding to Basket (Priority: P1)

A Customer browsing a product wants to add more than one unit in a single action. Currently the product detail screen only allows adding one unit at a time, and tapping "Add to Cart" repeatedly does not increase the quantity. The Customer must be able to select how many units they want and add them all in one step.

**Why this priority**: Inability to add more than one unit is a functional blocker for any customer buying in bulk (e.g., multiple pints of milk). It is the highest-impact gap and a prerequisite for meaningful discount scenarios.

**Independent Test**: Navigate to any in-stock product, set quantity to 3, press "Add to Cart", then open the Cart and confirm the item shows quantity 3 and the correct line total.

**Acceptance Scenarios**:

1. **Given** a Customer is on the Product Detail screen for an in-stock product, **When** they increase the quantity selector to 3 and tap "Add to Cart", **Then** the Cart contains that product with quantity 3 and a line total of 3 × unit price.
2. **Given** a Customer has already added a product to the Cart, **When** they return to the Product Detail screen and add 2 more units, **Then** the Cart shows the combined quantity (previous + 2) and the updated line total.
3. **Given** a Customer sets a quantity greater than the available stock, **When** they tap "Add to Cart", **Then** they see a clear message indicating the maximum available quantity and the quantity is capped at stock level.
4. **Given** an out-of-stock product, **When** a Customer views the product, **Then** the quantity selector and "Add to Cart" button are both disabled.

---

### User Story 2 — Persistent Basket Navigation (Priority: P1)

A Customer who has added items to their basket should always be able to navigate to the Cart without waiting for a temporary link to appear. Currently a "View Cart →" link appears briefly after adding a product and then disappears, leaving no route to the Cart without manually navigating back. The Cart access point must be persistently visible throughout the shopping experience.

**Why this priority**: Equally critical to quantity selection — without a permanent route to the Cart, customers who have already added items cannot proceed to checkout without luck or extra steps, directly harming conversion.

**Independent Test**: Add any product to the Cart, wait 10 seconds, and confirm there is still a visible, tappable route to the Cart screen at all times.

**Acceptance Scenarios**:

1. **Given** a Customer has at least one item in the Cart, **When** they are on the Product Listing screen, **Then** a Cart button or indicator is permanently visible and navigates to the Cart when tapped.
2. **Given** a Customer has at least one item in the Cart, **When** they are on the Product Detail screen, **Then** a Cart button or indicator is permanently visible regardless of how much time has passed since the last "Add to Cart" action.
3. **Given** the Cart is empty, **When** a Customer is on any screen, **Then** the Cart navigation is still accessible (but may indicate 0 items).
4. **Given** a Customer taps the persistent Cart button, **Then** they are taken directly to the Cart screen.

---

### User Story 3 — Discount Eligibility Visible on Products (Priority: P2)

A Customer should be able to see which products are eligible for promotions or bundle discounts before adding them to their basket. Currently no discount information is surfaced on any product listing or product detail screen, so customers cannot make informed purchasing decisions to take advantage of available deals (e.g., the "3-for-2 Chocolate" or "Coffee & Bread Bundle" promotions).

**Why this priority**: Important for business value and customer satisfaction, but does not block the core shopping journey. Implemented after the two functional blockers above.

**Independent Test**: View the Product Listing and the Product Detail screen for at least one product that qualifies for a discount. Confirm the applicable promotion is displayed on both screens, and that completing a qualifying purchase applies the discount at checkout.

**Acceptance Scenarios**:

1. **Given** a product is part of an active promotion, **When** a Customer views the Product Listing, **Then** a promotion badge or label is displayed on that product's listing entry.
2. **Given** a product is part of an active promotion, **When** a Customer views the Product Detail screen, **Then** the promotion name and a brief description of the qualifying condition are displayed (e.g., "Buy 2, get 1 free" or "Part of Coffee & Bread Bundle — 15% off").
3. **Given** a product is not part of any active promotion, **When** a Customer views its listing or detail, **Then** no promotion information is shown.
4. **Given** a Customer adds qualifying products to meet a discount condition and proceeds to checkout, **Then** the discount is applied and the saving is shown on the Order Summary.
5. **Given** a Customer reads a promotion label on a product, **When** they add the qualifying combination to the Cart and view the Cart, **Then** the applied discount is reflected in the Cart total.

---

### Edge Cases

- What happens when a Customer tries to add more units than are in stock via the quantity selector? The maximum selectable value must be capped at available stock and the user informed.
- What happens when stock is reduced between a Customer setting the quantity and tapping "Add to Cart"? The system should show an error reflecting the now-reduced availability.
- What happens when the Cart has 0 items — is the Cart navigation button still shown? Yes, with a 0 or empty state indicator.
- What happens when a promotion expires while a Customer is mid-session? Discount eligibility should reflect the state at checkout time; the promotion badge may still show on the product until the page refreshes.
- What if a product qualifies for more than one promotion? All applicable promotion labels should be shown on the product detail screen.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to select a quantity between 1 and the product's available stock level before adding a product to the Cart.
- **FR-002**: The quantity selector MUST default to 1 on each visit to a Product Detail screen.
- **FR-003**: Tapping "Add to Cart" MUST add the selected quantity of the product to the Cart in a single operation.
- **FR-004**: If the Customer has previously added the same product to the Cart, the selected quantity MUST be added to the existing Cart quantity (not replace it).
- **FR-005**: The quantity selector MUST be disabled (non-interactive) when the product is out of stock.
- **FR-006**: The Cart must be accessible via a persistent navigation element visible on the Product Listing screen and the Product Detail screen at all times, not only temporarily after an add-to-cart action.
- **FR-007**: The persistent Cart indicator MUST display the total unit count across all Cart items (e.g., 3 milk + 1 bread = badge shows "4"), updating immediately after each "Add to Cart" action.
- **FR-008**: Products that are part of at least one active promotion MUST display a promotion label on the Product Listing screen.
- **FR-009**: The Product Detail screen MUST display the name and qualifying condition of every active promotion that includes that product.
- **FR-010**: Promotion labels on the Product Listing and Product Detail screens MUST accurately reflect currently active promotions only.
- **FR-011**: At Checkout, all promotions for which the Cart qualifies MUST be applied and stacked (every qualifying discount is applied, not just the highest-value one), each displayed as a separate line-item saving on the Order Summary.

### Key Entities

- **Product**: An item available for purchase; has a name, price, stock level, and zero or more associated promotions.
- **Promotion**: A discount rule with a name, qualifying condition (e.g., minimum spend, required product combination, buy-X-get-Y), and saving value. Linked to one or more Products.
- **Cart Item**: A product in the active Cart with a chosen quantity. Quantity is mutable and bounded by available stock.
- **Cart**: The active shopping session containing Cart Items, a subtotal, applied discounts, and a total.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A Customer can add any quantity from 1 to the product's available stock in a single "Add to Cart" action, verified by the Cart reflecting the correct quantity immediately after.
- **SC-002**: A persistent Cart entry point is visible on all product-browsing screens within 0 seconds of page load — no waiting period required.
- **SC-003**: The Cart item count shown on the persistent entry point updates immediately after each "Add to Cart" action without requiring any navigation.
- **SC-004**: All products participating in at least one active promotion display a promotion label; products with no active promotions display no label.
- **SC-005**: A Customer who builds a qualifying Cart (e.g., 2 dark chocolate bars) and proceeds to checkout receives the correct discount (e.g., 3rd item free) on the Order Summary without any additional manual action.
- **SC-006**: 100% of active promotions seeded at startup are discoverable by browsing product listings and detail screens before adding any item to the Cart.

---

## Clarifications

### Session 2026-03-08

- Q: Does the Cart badge count distinct product types or total units across all products? → A: Total units (e.g., 3 milk + 1 bread = "4").
- Q: Which promotions should be seeded at startup? → A: Two promotions — "3-for-2 dark chocolate" (buy 2 dark chocolate bars, get 1 free) and "Coffee & Bread Bundle" (coffee + any bread = 15% off both items).
- Q: When a Cart qualifies for multiple promotions simultaneously, how are discounts applied? → A: All qualifying promotions apply and stack (customer receives every discount earned).

---

## Assumptions

- The set of promotions is defined at startup (seeded) and does not change during a session; no admin interface for managing promotions is in scope. Two promotions are seeded: (1) "3-for-2 dark chocolate" — buy 2 dark chocolate bars, get the 3rd free; (2) "Coffee & Bread Bundle" — add any coffee and any bread product, receive 15% off both items.
- "Available stock" means the current stock level at the time the Customer views the product, before reservation; the system enforces stock limits at checkout.
- The persistent Cart navigation element may be implemented as a header icon, a tab bar button, or a floating action button — the exact form is a design decision outside this spec.
- Quantity increases via the detail screen are cumulative with existing Cart quantities (add to, not replace).
- The minimum selectable quantity is always 1; a Customer cannot set 0 via the selector (removal is handled from the Cart screen).
- Both mobile and web platforms are in scope for all three user stories.
