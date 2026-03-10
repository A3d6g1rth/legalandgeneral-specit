# Feature Specification: Retail Shopping App

**Feature Branch**: `001-retail-shopping-app`
**Created**: 2026-03-08
**Status**: Ready
**Input**: Full-Stack Take-Home Exercise — Legal & General

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse Product Catalogue (Priority: P1)

A Customer opens the app and sees all available products. For each product the Customer
can see its name, price, and current stock availability at a glance. The Customer can
tap any product to view its full details before deciding whether to add it to their Cart.

**Why this priority**: This is the entry point of every shopping session. Without a
browsable catalogue the Customer cannot discover products, which makes all other
journeys impossible.

**Independent Test**: Verify that a Customer can launch the app and see at least five
pre-seeded products with name, price, and stock status displayed — this delivers the
ability to discover purchasable items without any other feature being complete.

**Acceptance Scenarios**:

1. **Given** the app has launched and the backend has seeded the ProductCatalogue,
   **When** the Customer opens the product listing,
   **Then** they see all available products, each showing name, price, and stock
   availability (in-stock or out-of-stock).

2. **Given** a product with StockLevel greater than zero,
   **When** the Customer taps the product,
   **Then** they see the product's full details (name, price, full description, current
   stock count).

3. **Given** a product whose StockLevel has been reduced to zero by prior Checkouts,
   **When** the Customer views the product listing,
   **Then** that product is clearly marked as out of stock.

---

### User Story 2 - Manage Cart (Priority: P1)

A Customer builds their Cart by adding Products from the catalogue. They can adjust
quantities or remove items at any time before Checkout. The Cart always shows a running
total that reflects the current items and any Discounts that apply. Stock is reserved
while the Cart is active so the same items cannot be double-sold to another Customer.

**Why this priority**: Cart management is the core transactional activity that bridges
product discovery and purchase. It must work correctly before Checkout can deliver value.

**Independent Test**: Verify that a Customer can add a Product to a new Cart, update
its quantity, remove it, and see the running total recalculate correctly — this
delivers a functional cart without requiring Checkout to be implemented.

**Acceptance Scenarios**:

1. **Given** a product with available stock,
   **When** the Customer adds it to their Cart,
   **Then** a CartItem is created in the Cart, a StockReservation is placed on that
   quantity, and the Cart running total updates.

2. **Given** a CartItem already in the Cart,
   **When** the Customer increases the CartItem quantity to a value within available
   stock,
   **Then** the StockReservation is adjusted and the running total updates accordingly.

3. **Given** a CartItem in the Cart,
   **When** the Customer removes it,
   **Then** the CartItem is removed, the StockReservation is released, and the running
   total updates.

4. **Given** a Cart with CartItems that qualify for a Discount,
   **When** the Customer views the Cart,
   **Then** the applicable Discount is shown and the discounted total is displayed.

5. **Given** an active Cart that has had no activity for 2 minutes,
   **When** the inactivity period elapses,
   **Then** all StockReservations for that Cart are automatically released, making the
   stock available to other Customers.

---

### User Story 3 - Checkout (Priority: P1)

A Customer reviews their Cart and initiates Checkout. If all CartItems have sufficient
stock the purchase succeeds: stock is decremented, Discounts are applied, and the
Customer receives a clear OrderSummary. If any CartItem lacks sufficient stock, Checkout
fails and the Customer receives actionable feedback identifying which items are the
problem.

**Why this priority**: Checkout is the business-critical outcome of the entire shopping
journey. Success or failure must be communicated clearly and stock integrity must be
maintained.

**Independent Test**: Verify two paths — (a) a Cart with available stock completes
Checkout and returns an OrderSummary with correct totals, and (b) a Cart with one item
exceeding stock is blocked with an item-level error message.

**Acceptance Scenarios**:

1. **Given** a Cart where all CartItems have sufficient StockLevel,
   **When** the Customer initiates Checkout,
   **Then** the purchase succeeds, StockLevels are decremented by the purchased
   quantities, all StockReservations for the Cart are released, and the Customer sees
   an OrderSummary containing itemised totals, applied Discounts, and the final amount.

2. **Given** a Cart where at least one CartItem quantity exceeds the available
   StockLevel,
   **When** the Customer initiates Checkout,
   **Then** Checkout is blocked, StockReservations are released, and the Customer
   receives a clear, item-specific reason explaining which Products are out of stock
   and by how much.

3. **Given** a Cart where the Customer qualifies for one or more Discounts,
   **When** the Customer initiates Checkout and it succeeds,
   **Then** all qualifying Discounts are applied automatically and are itemised in the
   OrderSummary — the Customer does not need to enter codes or manually select them.

4. **Given** a Checkout has just completed (success or failure),
   **When** the system processes the result,
   **Then** all StockReservations associated with that Cart are released regardless of
   outcome.

---

### Edge Cases

- **Quantity exceeds available stock on add/update**: The request is rejected with an
  `INSUFFICIENT_STOCK` error. The CartItem retains its previous quantity (or is not
  added if it did not previously exist). The Customer sees a message stating how many
  units are actually available.

- **Stock depleted between reservation and checkout (another Cart checked out first)**:
  At Checkout time, the stock gate re-evaluates available stock using the live state.
  If insufficient stock is found, Checkout fails with `INSUFFICIENT_STOCK` and the
  Customer is shown the shortfall. Their own reservation is released. They must start
  a new Cart.

- **Checkout on an empty Cart**: Rejected immediately with an `EMPTY_CART` error
  before any stock evaluation occurs. The Cart remains active.

- **CartInactivity timer fires during the Checkout screen**: If the Customer taps
  "Checkout" after their Cart has expired, the BFF returns a `409 CART_NOT_ACTIVE`
  response. The app displays a clear message: "Your cart has expired due to inactivity.
  Please start a new shopping session." A "Start New Cart" action is shown.

- **Multiple Discounts qualify simultaneously**: All qualifying Discounts are applied
  and stack. For example, if the Cart meets both the Summer Sale (10% off ≥ £20) and
  the Big Basket Reward (£5 off ≥ £35) thresholds, both savings appear in the
  OrderSummary and the total reflects both reductions.

## Requirements *(mandatory)*

### Functional Requirements

**Product Catalogue**

- **FR-001**: System MUST display a listing of all Products, each showing name, price,
  and current stock availability.
- **FR-002**: System MUST allow a Customer to view full details for a specific Product
  (name, price, description, current StockLevel).
- **FR-003**: System MUST seed the ProductCatalogue with at least 5 Products with
  realistic names, prices, and starting StockLevels when the backend starts. Seed data
  is not modifiable via any user-facing flow.

**Discount Catalogue**

- **FR-004**: System MUST seed the DiscountCatalogue with a variety of promotional
  Discount types when the backend starts. Seed data is not modifiable via any
  user-facing flow.
- **FR-005**: System MUST allow a Customer to view active Discounts and their details.

**Cart Management**

- **FR-006**: System MUST create a new Cart session for a Customer when they begin
  shopping.
- **FR-007**: Customer MUST be able to add a Product to their Cart specifying a
  quantity; the system MUST place a StockReservation for that quantity immediately.
- **FR-008**: Customer MUST be able to update the quantity of a CartItem; StockReservation
  MUST be adjusted accordingly.
- **FR-009**: Customer MUST be able to remove a CartItem from their Cart; the
  StockReservation MUST be released immediately.
- **FR-010**: System MUST display the Cart's running total, reflecting current CartItems
  and any automatically applicable Discounts.
- **FR-011**: System MUST automatically release all StockReservations for a Cart that
  has been inactive for exactly 2 minutes.

**Checkout**

- **FR-012**: System MUST block Checkout if any CartItem's quantity exceeds the
  Product's available StockLevel (StockLevel minus active StockReservations from other
  Carts), and MUST return item-specific, Customer-readable failure reasons.
- **FR-013**: System MUST apply all qualifying Discounts automatically at Checkout
  without requiring Customer input.
- **FR-014**: System MUST decrement each Product's StockLevel by the purchased quantity
  on a successful Checkout.
- **FR-015**: System MUST return an OrderSummary to the Customer on a successful
  Checkout, containing: itemised products and quantities, applied Discounts, and the
  final total.
- **FR-016**: System MUST release all StockReservations for a Cart upon Checkout
  completion, regardless of whether the Checkout succeeded or failed.

**Error Handling**

- **FR-017**: The system MUST provide clear, Customer-readable error messages for all
  failure states; raw error objects or blank screens MUST NOT be shown to the Customer.

### Key Entities

- **Customer**: The sole actor in the system. Identified by their active Cart session;
  no personal data is stored.
- **Product**: A purchasable item. Attributes: name, price, description, StockLevel
  (the current available quantity, decremented on successful Checkout).
- **ProductCatalogue**: The complete collection of Products, seeded at startup and
  held in memory. StockLevels change at runtime; names and prices do not.
- **Cart**: A Customer's active shopping session. Contains zero or more CartItems.
  Has a last-activity timestamp used to detect CartInactivity.
- **CartItem**: A single Product within a Cart, with a quantity chosen by the Customer.
- **StockReservation**: A hold placed on a Product's stock for an active CartItem.
  Prevents the same stock from being sold to multiple Customers simultaneously. Released
  on CartItem removal, Checkout completion, or CartInactivity timeout.
- **Discount**: A promotional rule evaluated at Checkout. Discount types and eligibility
  rules are defined in seed data. Applied automatically; not selectable by the Customer.
- **DiscountEngine**: The component responsible for evaluating which Discounts apply to
  a given Cart at Checkout time.
- **DiscountCatalogue**: The complete collection of active Discounts, seeded at startup.
- **OrderSummary**: The receipt returned to the Customer on a successful Checkout.
  Contains: purchased items and quantities, applied Discounts, and the final amount paid.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A Customer can browse all pre-seeded Products, view a product's detail,
  add it to their Cart, and complete Checkout in a single end-to-end session without
  encountering any unhandled errors.
- **SC-002**: A Checkout that would exceed available stock is blocked 100% of the time
  and always returns a Customer-readable explanation identifying the specific
  out-of-stock items.
- **SC-003**: Applicable Discounts are applied automatically in 100% of qualifying
  Checkouts — the Customer never needs to take action to receive a Discount.
- **SC-004**: Stock reserved by an inactive Cart is released within 2 minutes of the
  last Cart activity and immediately becomes available for other Customers to purchase.
- **SC-005**: A reviewer following `SOLUTION.md` from a clean repository clone can run
  both the backend and the mobile app locally without encountering undocumented setup
  steps.
- **SC-006**: The full test suite runs to completion with all tests passing via a single
  documented command.

## Assumptions

- No authentication or user accounts are required. Each Cart session is anonymous and
  ephemeral.
- All data is held in memory. Nothing persists between backend restarts.
- Checkout does not integrate with a real payment provider — the financial transaction
  is simulated.
- Stock reservations prevent double-selling: a Product's reservable stock equals its
  StockLevel minus the sum of all active StockReservations from other Carts.
- Four Discount types are seeded: (1) percentage off on minimum spend, (2) bundle
  percentage off when specific products appear together in the Cart, (3) fixed amount
  off on minimum spend, and (4) buy-X-get-Y-free on a single product. All four stack
  when multiple rules qualify simultaneously. Full details documented in `SOLUTION.md`.
- The mobile app connects to the backend at a configurable local URL (not a
  deployed cloud endpoint).
- The 2-minute CartInactivity timer resets on every Cart mutation (add, update, remove)
  and is measured from the last such action.
