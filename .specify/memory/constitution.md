<!--
SYNC IMPACT REPORT
==================
Version change: 1.0.0 → 2.0.0 (MAJOR — all five principles renamed and substantively
  redefined; Technology Standards section replaced with concrete fixed stack)
Modified principles:
  I.  "Test-First (NON-NEGOTIABLE)"            → "Test-Driven Design (NON-NEGOTIABLE)"
  II. "Clean Architecture & Separation of Concerns" → "Ubiquitous Language & Domain Fidelity"
  III."API Contract-First"                     → "BFF-First API Design (Consumer-Driven)"
  IV. "Type Safety End-to-End"                 → "Domain Invariant Enforcement"
  V.  "Simplicity & YAGNI"                     → "Scope Discipline & Simplicity"
Renamed sections:
  "Technology Standards" → "Fixed Technology Constraints"
Added: canonical domain glossary in Principle II
Removed: generic stack options (Python, relational DB) — stack is now fixed by exercise
Templates reviewed:
  ✅ .specify/templates/plan-template.md
       — Constitution Check gate still valid; no structural changes needed
  ✅ .specify/templates/spec-template.md
       — Acceptance Scenario format aligns with domain invariants; no changes needed
  ✅ .specify/templates/tasks-template.md
       — Phase structure and [P] tagging align with new principles; no changes needed
  ✅ .specify/templates/agent-file-template.md — generic; no changes needed
  ✅ .specify/templates/checklist-template.md  — generic; no changes needed
Follow-up TODOs: none — PDF fully read; all principles grounded in exercise spec.
-->

# Legal & General Retail Shopping Exercise Constitution

## Core Principles

### I. Test-Driven Design (NON-NEGOTIABLE)

All production logic MUST be written test-first. For every discrete behaviour — NestJS
service method, API endpoint, React Native integration point — a failing test MUST be
written and confirmed failing before the corresponding implementation begins. The
Red-Green-Refactor cycle is strictly enforced; partial cycles (e.g., implement first
then write tests) are not permitted.

The test suite MUST cover at minimum:
- Checkout success path: all CartItems have sufficient StockLevel → stock decremented,
  OrderSummary returned.
- Checkout failure path: at least one CartItem lacks sufficient StockLevel → checkout
  blocked, actionable error returned to the Customer.
- StockReservation release: a Cart inactive for 2 minutes MUST have its reserved stock
  automatically released.
- Discount application: qualifying Customers MUST have Discounts applied automatically
  at Checkout without manual selection.
- Cart operations: add CartItem, update quantity, remove CartItem.

`npm run test` (or the equivalent command documented in `SOLUTION.md`) MUST execute
the full test suite without any manual setup step beyond what `SOLUTION.md` describes.

**Rationale**: TDD is the primary mechanism for specifying and verifying domain
invariants. In a retail domain, an untested stock or discount rule is a defect waiting
to surface in the reviewer walkthrough.

### II. Ubiquitous Language & Domain Fidelity

The domain vocabulary defined in the exercise spec MUST be used consistently and
verbatim across all code, tests, API contracts, and documentation. The canonical
glossary is:

| Term | Meaning |
|---|---|
| **Customer** | The sole actor; browses products, manages a cart, checks out |
| **Product** | A purchasable item with name, price, and StockLevel |
| **ProductCatalogue** | The in-memory collection of all Products |
| **Cart** | A Customer's active shopping session; contains CartItems |
| **CartItem** | A single Product within a Cart, with a quantity |
| **Checkout** | The act of purchasing all CartItems in a Cart |
| **OrderSummary** | The result returned to the Customer on successful Checkout |
| **Discount** | A promotional rule applied automatically at Checkout |
| **DiscountEngine** | The service that evaluates and applies Discounts |
| **DiscountCatalogue** | The in-memory collection of active Discounts |
| **StockLevel** | The current available quantity of a Product |
| **StockReservation** | Stock held for an active Cart, unavailable to other Carts |
| **CartInactivity** | A Cart with no activity for 2 minutes; triggers reservation release |

No synonyms (e.g., "Basket" for Cart, "Item" for CartItem, "Invoice" for OrderSummary,
"Inventory" for StockLevel) are permitted without explicit justification in `SOLUTION.md`.
This language MUST appear identically in NestJS module/class/service names, React Native
screen/component names, and test `describe`/`it` block labels.

**Rationale**: A shared vocabulary between the exercise spec, the codebase, and the
reviewer walkthrough eliminates ambiguity and demonstrates domain comprehension — a
primary evaluation criterion.

### III. BFF-First API Design (Consumer-Driven)

The NestJS API is a Backend for Frontend: it exists solely to serve the React Native
app. API endpoint shape, payload structure, and response design MUST be determined by
what the mobile Customer journey requires, not by what is simplest to implement
server-side.

- API contracts (endpoint paths, request/response schemas, HTTP status codes) MUST be
  defined before any backend or frontend implementation begins.
- Each endpoint MUST map to a specific Customer journey step (browse catalogue, view
  product, manage cart, checkout). Generic CRUD endpoints are not permitted.
- Both BFF implementation and React Native integration MUST conform to the agreed
  contracts. Deviations MUST be documented in `SOLUTION.md`.

**Rationale**: Consumer-driven API design prevents the common failure mode of building
an API that is technically correct but forces the mobile client into awkward
multi-request choreography or client-side business logic.

### IV. Domain Invariant Enforcement

All business rules MUST be enforced at the domain/service layer, never in API
controllers or React Native UI components. The mandatory invariants are:

1. **Stock gate**: A Cart MUST NOT be checked out if any CartItem's quantity exceeds
   the Product's available StockLevel (StockLevel minus existing StockReservations from
   other Carts). Checkout MUST fail with a Customer-readable reason for each
   insufficient item.
2. **Reservation release on inactivity**: A Cart's StockReservations MUST be
   automatically released after exactly 2 minutes of CartInactivity. The released
   StockLevel MUST immediately become available to other Carts.
3. **Reservation release on checkout**: StockReservations MUST be released on both
   successful and failed Checkout, never left dangling.
4. **Automatic discount application**: All Discounts for which a Cart qualifies MUST
   be applied automatically at Checkout. The Customer MUST NOT be required (or able)
   to manually select or apply Discounts.
5. **Stock decremented on success**: A successful Checkout MUST decrement each
   Product's StockLevel by the purchased CartItem quantity before returning the
   OrderSummary.

NestJS controllers and React Native screens are presentation adapters only — they
MUST NOT contain conditional business logic; they delegate to domain services.

**Rationale**: Placing invariants in the domain layer makes them independently
testable, reusable, and visible — which is exactly what TDD enables and what reviewers
verify during the walkthrough.

### V. Scope Discipline & Simplicity

Implement only what the exercise specification requires, respecting the 4-hour time
budget. The following scope boundaries are fixed:

- **Storage**: In-memory only. No databases, ORMs, file system, or external services.
- **Auth**: No authentication or authorisation of any kind.
- **Seed data**: ProductCatalogue and DiscountCatalogue are hardcoded at BFF startup.
  No API endpoints for creating, updating, or deleting Products or Discounts are
  required or permitted.
- **Deployment**: Local only. No Docker, CI/CD, or cloud infrastructure.

Premature abstractions, speculative generalisations, and gold-plating are prohibited.
Architecture and navigation decisions in the React Native app MUST be documented in
`SOLUTION.md` with concise rationale. Any complexity beyond the minimum necessary MUST
be justified in the plan's Complexity Tracking table.

**Rationale**: Reviewers evaluate solution clarity and pragmatic judgement as much as
technical correctness. An over-engineered solution within a 4-hour window signals poor
scope awareness.

## Fixed Technology Constraints

The following stack is mandated by the exercise and is not negotiable:

- **BFF**: NestJS with TypeScript. Module structure MUST reflect the domain glossary
  (e.g., `CartModule`, `CheckoutModule`, `ProductModule`, `DiscountModule`).
- **Mobile client**: React Native with TypeScript. Screen names MUST reflect the domain
  (e.g., `ProductListingScreen`, `ProductDetailScreen`, `CartScreen`, `CheckoutScreen`).
- **TypeScript**: Strict mode MUST be enabled in both projects. Implicit `any` is not
  permitted. Shared domain types (e.g., `Product`, `Cart`, `OrderSummary`) MUST be
  defined in a single location and imported, never duplicated.
- **Testing**: Both BFF and React Native app MUST have test coverage. `npm run test`
  (or the documented equivalent) MUST run the full suite cleanly.
- **Linting & formatting**: ESLint and Prettier (or equivalents) MUST be configured and
  passing before submission.
- **Configuration**: The React Native app's BFF base URL MUST be configurable via a
  config or `.env` file, not hardcoded in component logic.

## Development Workflow

- **Plan before code**: A feature specification (`spec.md`) and implementation plan
  (`plan.md`) MUST exist before implementation tasks begin.
- **Constitution Check gate**: Every `plan.md` MUST include a Constitution Check section
  confirming compliance with all five principles before Phase 0 research proceeds.
- **Definition of Done**: A task is done when: implementation is complete, all tests
  pass, TypeScript compiles without errors, linting is clean, and the feature satisfies
  its acceptance scenarios end-to-end.
- **SOLUTION.md is mandatory**: The submitted repository MUST include `SOLUTION.md`
  documenting how to run the BFF, the React Native app, and the full test suite; all
  assumptions made; the discount types implemented and how the DiscountEngine works;
  and the data persistence approach.
- **Commit discipline**: Each commit MUST represent a logical unit of work with a
  descriptive message (imperative mood, ≤72 chars subject line).

## Governance

This constitution supersedes all other practices and preferences. Amendments require:
1. A documented rationale explaining why the amendment is necessary.
2. An updated version number following semantic versioning:
   - MAJOR: principle removals, renames, or backward-incompatible redefinitions.
   - MINOR: new principle or section added, or materially expanded guidance.
   - PATCH: clarifications, wording fixes, non-semantic refinements.
3. A migration note if existing specs or plans are affected.

All plan reviews MUST verify compliance with the Core Principles via the Constitution
Check gate. Complexity violations MUST be recorded in the plan's Complexity Tracking
table with explicit justification.

**Version**: 2.0.0 | **Ratified**: 2026-03-08 | **Last Amended**: 2026-03-08
