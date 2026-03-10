# Feature Specification: Web Support for Shopping App

**Feature Branch**: `002-web-support`
**Created**: 2026-03-08
**Status**: Draft
**Input**: User description: "Add web support for the shopping app"

## Clarifications

### Session 2026-03-08

- Q: Should the web app be delivered by extending the existing app to a web platform target (same codebase) or as a separate standalone web application? → A: Extend the existing app to add web as a new platform target (same codebase).
- Q: Should the Cart session persist across a browser page refresh? → A: Yes — persist the Cart ID in browser session storage so the Cart survives a refresh as long as the BFF session is still active.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse Product Catalogue via Browser (Priority: P1)

A Customer opens the shopping app in a web browser and sees all available products. For
each product they can see its name, price, and current stock availability. The Customer
can click any product to view its full details before deciding to add it to their Cart.
The experience is visually coherent and usable on both desktop and mobile browser
viewports.

**Why this priority**: Product browsing is the entry point of every shopping session on
web. Without a functional product listing page in the browser the entire web experience
is non-functional. All other web stories depend on this working.

**Independent Test**: Verify that a Customer can navigate to the app in a web browser
and see at least five pre-seeded products with name, price, and stock status displayed.
This delivers discoverable, purchasable items on web without any other web feature
needing to be complete.

**Acceptance Scenarios**:

1. **Given** the Customer opens the app URL in a web browser,
   **When** the product listing loads,
   **Then** they see all available products, each showing name, price, and stock
   availability (in-stock or out-of-stock).

2. **Given** a product with stock greater than zero,
   **When** the Customer clicks the product,
   **Then** they see the product's full details (name, price, full description, current
   stock count).

3. **Given** a product whose stock has been reduced to zero,
   **When** the Customer views the product listing in their browser,
   **Then** that product is clearly marked as out of stock.

4. **Given** the Customer is using a desktop browser window,
   **When** they view the product listing,
   **Then** the layout is legible and usable without horizontal scrolling.

---

### User Story 2 - Manage Cart in Browser (Priority: P1)

A Customer builds their Cart by adding products from the catalogue while using a web
browser. They can adjust quantities or remove items at any time before Checkout. The
Cart always shows a running total that reflects current items and any applicable
Discounts. Stock is reserved while the Cart is active so the same items cannot be
double-sold.

**Why this priority**: Cart management bridges product discovery and purchase. It must
work correctly in the browser before Checkout can deliver value, and it shares the same
backend reservation logic as the mobile app.

**Independent Test**: Verify that a Customer using a web browser can add a Product to
a new Cart, update its quantity, remove it, and see the running total recalculate
correctly — this delivers a functional cart on web without requiring Checkout to be
implemented.

**Acceptance Scenarios**:

1. **Given** a product with available stock,
   **When** the Customer adds it to their Cart via the browser,
   **Then** a CartItem is created, a StockReservation is placed, and the running total
   updates.

2. **Given** a CartItem in the Cart,
   **When** the Customer increases the quantity to a value within available stock,
   **Then** the StockReservation is adjusted and the running total updates accordingly.

3. **Given** a CartItem in the Cart,
   **When** the Customer removes it via the browser,
   **Then** the CartItem is removed, the StockReservation is released, and the running
   total updates.

4. **Given** a Cart with items that qualify for a Discount,
   **When** the Customer views the Cart in their browser,
   **Then** the applicable Discount is shown and the discounted total is displayed.

5. **Given** a Cart that has had no activity for 2 minutes,
   **When** the inactivity period elapses,
   **Then** all StockReservations for that Cart are automatically released and the
   Customer is informed that their cart has expired.

---

### User Story 3 - Checkout via Browser (Priority: P1)

A Customer reviews their Cart in the browser and initiates Checkout. If all CartItems
have sufficient stock the purchase succeeds, stock is decremented, Discounts are applied,
and the Customer receives a clear OrderSummary. If any CartItem lacks sufficient stock,
Checkout fails and the Customer receives actionable feedback identifying which items are
the problem.

**Why this priority**: Checkout is the business-critical outcome of the shopping
journey on web. Without it the web channel cannot convert visitors to buyers.

**Independent Test**: Verify two paths in a browser — (a) a Cart with available stock
completes Checkout and displays an OrderSummary with correct totals, and (b) a Cart with
one item exceeding stock is blocked with an item-level error message.

**Acceptance Scenarios**:

1. **Given** a Cart where all CartItems have sufficient stock,
   **When** the Customer initiates Checkout via the browser,
   **Then** the purchase succeeds, StockLevels are decremented, StockReservations are
   released, and the Customer sees an OrderSummary with itemised totals, applied
   Discounts, and the final amount.

2. **Given** a Cart where at least one CartItem quantity exceeds available stock,
   **When** the Customer initiates Checkout,
   **Then** Checkout is blocked, StockReservations are released, and the Customer
   receives a clear, item-specific message explaining which Products are out of stock.

3. **Given** a Cart where the Customer qualifies for one or more Discounts,
   **When** Checkout succeeds,
   **Then** all qualifying Discounts are applied automatically and itemised in the
   OrderSummary without the Customer needing to enter codes.

4. **Given** Checkout has completed (success or failure),
   **When** the system processes the result,
   **Then** all StockReservations for that Cart are released regardless of outcome.

---

### User Story 4 - Consistent Experience Across Platforms (Priority: P2)

A Customer who has previously used the mobile app finds the web version familiar and
functionally equivalent. The same products, pricing, Discounts, and stock levels are
visible on both platforms. The web experience does not introduce new workflows or
require learning a separate mental model.

**Why this priority**: Parity with the mobile app protects brand consistency and
prevents customer confusion. Gaps in feature coverage on web (e.g. missing Discounts
or different stock rules) would undermine trust.

**Independent Test**: Verify that all functional requirements from the existing mobile
app spec (product listing, cart management, checkout, discounts, stock reservation) are
exercisable via the web browser, connecting to the same backend.

**Acceptance Scenarios**:

1. **Given** the mobile app and web app both connect to the same backend,
   **When** a Customer adds an item to a Cart via the web app,
   **Then** the StockReservation is visible to the backend and prevents double-selling
   in the same way as a mobile Cart.

2. **Given** a product is out of stock (StockLevel = 0),
   **When** a Customer views that product on both the web and mobile app,
   **Then** both platforms show it as out of stock without discrepancy.

---

### Edge Cases

- **Browser page refresh mid-session**: The Cart ID is stored in browser session storage.
  On refresh, the app restores the same Cart session from the BFF. If the Cart has since
  expired (2-minute inactivity), the BFF returns `409 CART_NOT_ACTIVE` and the Customer
  is prompted to start a new session.
- **Cart expires while browser tab is in background**: When the Customer returns to the
  tab after the 2-minute inactivity window, the app detects the expired Cart and prompts
  them to start a new session.
- **Network error during Checkout**: The Customer receives a clear error message; the
  Cart state is preserved so they can retry.
- **Small/narrow viewport (mobile browser)**: The layout remains usable and all key
  actions (add to cart, checkout) remain accessible without zooming.
- **Multiple browser tabs open**: Each tab operates its own independent Cart session;
  tabs do not interfere with each other.

## Requirements *(mandatory)*

### Functional Requirements

**Web Access**

- **FR-001**: The shopping app MUST be accessible via a standard web browser without
  requiring installation of any native application.
- **FR-002**: The web app MUST connect to the same BFF as the mobile app, using a
  configurable backend URL.

**Product Catalogue (Web)**

- **FR-003**: The web app MUST display a listing of all Products, each showing name,
  price, and current stock availability.
- **FR-004**: The web app MUST allow a Customer to view full details for a specific
  Product (name, price, description, current stock count).

**Cart Management (Web)**

- **FR-005**: The web app MUST allow a Customer to create a new Cart and add Products
  to it, with a StockReservation placed immediately.
- **FR-006**: The web app MUST allow a Customer to update CartItem quantities and remove
  CartItems, with StockReservations adjusted or released accordingly.
- **FR-007**: The web app MUST display the Cart's running total including any
  automatically applicable Discounts.
- **FR-008**: The web app MUST inform the Customer when their Cart has expired due to
  inactivity and provide a clear path to start a new session.
- **FR-009**: The web app MUST preserve the Customer's Cart session across a browser
  page refresh by persisting the Cart identifier in browser session storage.

**Checkout (Web)**

- **FR-010**: The web app MUST allow a Customer to initiate Checkout and display an
  OrderSummary on success.
- **FR-011**: The web app MUST display item-specific, Customer-readable error messages
  when Checkout is blocked due to insufficient stock.
- **FR-012**: The web app MUST apply all qualifying Discounts automatically at Checkout,
  consistent with the mobile app behaviour.

**Responsive Layout**

- **FR-013**: The web app MUST be usable on desktop viewport widths (≥1024px) without
  horizontal scrolling.
- **FR-014**: The web app MUST be usable on common mobile browser viewport widths
  (≥375px) without requiring zoom.

**Error Handling**

- **FR-015**: The web app MUST display clear, Customer-readable messages for all
  failure states; raw error objects or blank screens MUST NOT be shown.

### Key Entities

- **Customer (Web)**: Same anonymous actor as in the mobile app. Identified only by
  their Cart session within the browser tab; no personal data stored.
- **Cart Session**: The web equivalent of the mobile Cart session, scoped to a single
  browser tab. Subject to the same 2-minute inactivity expiry rule.
- All other entities (Product, ProductCatalogue, CartItem, StockReservation, Discount,
  DiscountCatalogue, OrderSummary) are shared with the mobile app via the common BFF.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A Customer can open the shopping app in a web browser, browse products,
  add items to a Cart, apply Discounts, and complete Checkout in a single end-to-end
  session without encountering unhandled errors.
- **SC-002**: All functional capabilities present in the mobile app (product browsing,
  cart management, Discounts, Checkout, stock reservation) are available and testable
  through the web browser.
- **SC-003**: A Checkout that would exceed available stock is blocked 100% of the time
  via the web app, and always returns a Customer-readable, item-specific explanation.
- **SC-004**: Applicable Discounts are applied automatically in 100% of qualifying web
  Checkouts — the Customer never needs to take action to receive a Discount.
- **SC-005**: The web app renders without layout breakage on desktop (≥1024px) and
  common mobile browser (≥375px) viewport widths.
- **SC-006**: A reviewer can run the web app locally by following documented setup
  steps without encountering undocumented dependencies.

## Assumptions

- The existing BFF remains unchanged; the web app is a new client consuming the same
  API endpoints already used by the mobile app.
- The web app is delivered by adding a web platform target to the existing app codebase
  (same shared components and navigation), not as a separate standalone application.
- No authentication is required. Each Cart session is anonymous and scoped to a single
  browser tab.
- All data is held in memory on the BFF. Nothing persists between backend restarts.
- Checkout does not integrate with a real payment provider; the financial transaction is
  simulated, consistent with the mobile app.
- The Cart ID is persisted in browser session storage so that a page refresh restores
  the same Cart session. If the Cart has expired server-side, the app handles the
  `409 CART_NOT_ACTIVE` response and prompts the Customer to start a new session.
- The 2-minute CartInactivity timer behaviour is unchanged; the web client must handle
  the `409 CART_NOT_ACTIVE` response.
