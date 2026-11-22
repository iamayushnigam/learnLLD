# LearnLLD: Parking Lot

A complete, runnable JavaScript low-level design exercise for a multi-floor parking lot. The code is intentionally dependency-free and uses Node.js built-ins so you can clone, run, inspect, and extend it for interview practice.

## What you'll learn

- Turning an open-ended prompt into requirements, assumptions, and invariants.
- Modeling entities and their relationships with an object-oriented design.
- Applying the Strategy pattern for spot allocation and fee calculation.
- Keeping payment integration behind a replaceable boundary.
- Protecting state transitions when payment fails.
- Writing deterministic tests by injecting a clock and ID generators.
- Explaining complexity, concurrency, persistence, and trade-offs in an interview.

## Requirements and assumptions

### Functional requirements

1. Park motorcycles, cars, and trucks in a multi-floor lot.
2. Select a compatible available space, preferring the smallest suitable spot.
3. Issue a unique ticket containing vehicle, spot, floor, and entry time.
4. Calculate a fee at exit and request payment.
5. Release the spot only after successful payment.
6. Report availability and reject invalid or repeated operations.

### Deliberate interview assumptions

- A motorcycle fits a motorcycle, compact, or large spot; a car fits compact or large; a truck fits only large.
- One vehicle occupies one spot. Real garages may allow motorcycles to share a space or trucks to span multiple spaces.
- Billing rounds up to whole hours after a configurable grace period. A stay entirely within the grace period is free.
- Fees are integer cents to avoid floating-point currency errors.
- The in-memory payment processor is a test/demo stand-in, not a real payment integration.
- State is in memory; persistence, distributed coordination, reservations, and physical gate hardware are follow-up design concerns.

Clarify these assumptions with the interviewer before coding. The requirements are deliberately scoped so the core domain can be implemented and tested in a short interview.

## Run it

```bash
npm test
npm start
```

Requires Node.js 20 or later. No `npm install` is needed.

## Example

```js
const {
  BestFitSpotAllocationStrategy,
  Car,
  EntryGate,
  ExitGate,
  HourlyFeeStrategy,
  MockPaymentProcessor,
  ParkingFloor,
  ParkingLot,
  ParkingSpot,
  SpotType,
} = require('./src');

const floor = new ParkingFloor('F1', [
  new ParkingSpot('F1-M1', SpotType.MOTORCYCLE, 'F1'),
  new ParkingSpot('F1-C1', SpotType.COMPACT, 'F1'),
  new ParkingSpot('F1-L1', SpotType.LARGE, 'F1'),
]);

const lot = new ParkingLot({
  name: 'Central Garage',
  floors: [floor],
  spotAllocationStrategy: new BestFitSpotAllocationStrategy(),
  feeStrategy: new HourlyFeeStrategy(),
  paymentProcessor: new MockPaymentProcessor(),
});

const entryGate = new EntryGate('ENTRY-1', lot);
const exitGate = new ExitGate('EXIT-1', lot);

const ticket = entryGate.issueTicket(new Car('ABC-123'));
console.log(ticket.spotId); // F1-C1
const receipt = exitGate.processExit(ticket.id, 'CARD');
console.log(receipt.amountCents);
```

The runnable version is in [`src/demo.js`](./src/demo.js); the public exports are in [`src/index.js`](./src/index.js).

## Class diagram (UML)

```mermaid
classDiagram
  class ParkingLot {
    -name
    -floors
    -tickets
    +park(vehicle) Ticket
    +unpark(ticketId, paymentMethod) Payment
    +getAvailability()
    +getTicket(ticketId)
  }
  class ParkingFloor {
    -id
    -spots
    +getSpots()
    +getAvailability()
  }
  class ParkingSpot {
    +id
    +type
    +floorId
    -currentVehicle
    +canFit(vehicle) boolean
    +park(vehicle)
    +release(vehicle)
  }
  class Vehicle {
    +licensePlate
    +type
  }
  class Ticket {
    +id
    +vehicle
    +spotId
    +floorId
    +issuedAt
    +status
    +payments
    +close(exitAt, feeCents)
  }
  class EntryGate {
    +issueTicket(vehicle) Ticket
  }
  class ExitGate {
    +processExit(ticketId, method) Payment
  }
  class SpotAllocationStrategy {
    <<interface>>
    +findSpot(floors, vehicle) ParkingSpot
  }
  class BestFitSpotAllocationStrategy
  class FeeStrategy {
    <<interface>>
    +calculateFee(ticket, exitAt) number
  }
  class HourlyFeeStrategy
  class PaymentProcessor {
    <<interface>>
    +process(amountCents, method) Payment
  }
  class Payment

  ParkingLot "1" o-- "*" ParkingFloor
  ParkingFloor "1" o-- "*" ParkingSpot
  ParkingSpot "0..1" --> "1" Vehicle : occupied by
  ParkingLot "1" o-- "*" Ticket : history
  Ticket "*" --> "1" Vehicle
  Ticket "*" --> "1" ParkingSpot : spotId
  EntryGate --> ParkingLot
  ExitGate --> ParkingLot
  ParkingLot --> SpotAllocationStrategy
  BestFitSpotAllocationStrategy ..|> SpotAllocationStrategy
  ParkingLot --> FeeStrategy
  HourlyFeeStrategy ..|> FeeStrategy
  ParkingLot --> PaymentProcessor
  Ticket "1" o-- "*" Payment
```

The strategy interfaces are represented as JavaScript classes whose base methods throw. JavaScript has no built-in interface keyword; subclasses provide the behavior.

## Main flows

### Entry

1. The entry gate delegates to `ParkingLot.park(vehicle)`.
2. The allocation strategy scans floors/spots and selects the smallest compatible free spot.
3. The lot reserves the spot and creates an active ticket with an injected-clock timestamp.
4. If no compatible spot exists, `ParkingFullError` is raised and no state changes.

### Exit

1. The exit gate delegates to `ParkingLot.unpark(ticketId, paymentMethod)`.
2. The lot verifies that the ticket exists and is active.
3. The fee strategy calculates the amount from entry/exit time and vehicle type.
4. For a nonzero fee, the payment processor returns a successful or failed payment.
5. On failure, the attempt is recorded, the ticket stays active, and the spot remains occupied.
6. On success (or a zero fee), the ticket closes and the spot is released.

```mermaid
sequenceDiagram
  actor Driver
  participant Gate as ExitGate
  participant Lot as ParkingLot
  participant Fees as FeeStrategy
  participant Pay as PaymentProcessor
  participant Spot as ParkingSpot

  Driver->>Gate: processExit(ticketId, method)
  Gate->>Lot: unpark(ticketId, method)
  Lot->>Fees: calculateFee(ticket, exitTime)
  Fees-->>Lot: feeCents
  opt fee is greater than zero
    Lot->>Pay: process(feeCents, method)
    Pay-->>Lot: Payment
  end
  alt payment succeeds or fee is zero
    Lot->>Spot: release(vehicle)
    Lot-->>Driver: receipt
  else payment fails
    Lot-->>Driver: PaymentFailedError
  end
```

## Code map

| Area | Responsibility |
| --- | --- |
| `src/domain/` | Vehicle, floor, spot, ticket, payment, enums, and domain errors |
| `src/strategies/` | Best-fit spot allocation and hourly fee calculation |
| `src/services/` | Payment processor abstraction and demo implementation |
| `src/gates/` | Entry/exit adapters that delegate to the lot |
| `src/parking-lot.js` | Coordinates operations and enforces the lifecycle |
| `test/parking-lot.test.js` | Behavior-focused tests, including failure paths |

## Design choices to explain in an interview

- **Encapsulation:** only `ParkingSpot` changes its occupant; only `Ticket` closes itself. `ParkingLot` coordinates, rather than exposing mutable maps.
- **Strategy pattern:** allocation and pricing can change independently without rewriting the lot. For example, add nearest-gate allocation or weekend pricing by implementing the corresponding strategy.
- **Payment boundary:** the domain depends on `PaymentProcessor`, not a vendor SDK. A real processor can replace the demo implementation.
- **Best-fit:** motorcycles prefer motorcycle spots, cars prefer compact, and trucks use large spots. If scanning all spots, allocation is `O(S)` per entry for `S` total spots; a type-indexed free-spot structure can reduce lookup time.
- **Failure safety:** a failed payment does not close the ticket or release the space. The failed attempt remains on the ticket for audit/demo purposes.
- **In-memory limitation:** this is a single-process model. It is not safe as-is for multiple application instances or durable financial records.

## Interview follow-ups

1. **How do you prevent two users from claiming one spot?** In one process the synchronous operation is atomic with respect to the event loop. With a database, claim using a transaction/conditional update or a unique active-occupancy constraint; handle conflicts and retry allocation.
2. **How would you scale allocation?** Track free spots by floor and type, update indexes on reserve/release, and make the index update part of the same transaction as occupancy.
3. **How would you persist tickets?** Store tickets, spot occupancy, and payment attempts with explicit state and timestamps. Use idempotency keys for payment/exit retries.
4. **How do you handle a timeout after charging?** Query/reconcile the provider using an idempotency key before retrying or releasing the spot.
5. **How do reservations fit?** Add a reservation lifecycle and expiry; reserved capacity must be excluded from normal allocation without allowing expired reservations to block indefinitely.
6. **What about lost tickets?** Define a policy (identity/plate lookup, maximum fee, or manual override) and log the override; do not silently free a spot.
7. **What if one vehicle uses multiple spots?** Model a parking allocation as a collection of spots and reserve/release the collection atomically.
8. **How would you show live availability?** Publish occupancy changes after commit and serve a read model/cache; the database remains authoritative.

## Extend it yourself

- Add an `ElectricVehicle` and charger-equipped spots with charging session billing.
- Add reservations and reservation expiration.
- Add lost-ticket handling with an explicit audit record.
- Implement a floor-aware or nearest-entry allocation strategy.
- Replace `MockPaymentProcessor` with a fake that simulates timeouts and idempotent retries.
- Add persistence while maintaining the same public domain behavior.

When presenting this in an interview, start with requirements and assumptions, draw the UML, walk through entry and exit, then discuss failure cases and how the in-memory design changes for a concurrent, persistent system.

## Deep design walkthrough

This section goes from the prompt to the implementation in the order you can use at a whiteboard.

### 1. Start by narrowing the problem

Parking lot is intentionally open-ended. Before proposing classes, ask questions and record decisions:

| Question | This implementation's answer | Why it matters |
| --- | --- | --- |
| Which vehicles are supported? | Motorcycle, car, truck | Defines vehicle categories and compatibility. |
| What spaces exist? | Motorcycle, compact, large | Defines allocation capacity. |
| Can one vehicle need multiple spaces? | No | Avoids atomic multi-spot allocation in the core exercise. |
| How are spots selected? | Smallest compatible space, floor order as tie-breaker | Makes allocation deterministic and reduces waste. |
| How is parking charged? | Per vehicle type, round up by hour after grace period | Defines fee strategy and time boundaries. |
| When is a spot freed? | After successful payment, or free exit | Avoids letting an unpaid ticket silently release capacity. |
| Must state survive restart? | No, in-memory only | Keeps the exercise focused; persistence is a scaling extension. |

Interview note: do not claim these choices are universal requirements. State them as assumptions and ask the interviewer to correct them.

### 2. State the invariants before coding

An invariant is a condition that must remain true after every successful operation:

1. A spot has at most one current vehicle.
2. A vehicle is assigned only to a compatible spot.
3. Every active ticket references the exact occupied spot assigned at entry.
4. A closed ticket cannot be exited a second time.
5. A failed payment keeps the ticket active and the spot occupied.
6. A successful exit closes the ticket and releases exactly its assigned spot.
7. Ticket IDs and spot IDs are unique within a lot.
8. Fees are non-negative safe integers measured in cents.

These are why `ParkingSpot` owns its occupied-vehicle state, why `ParkingLot` checks strategy outputs, and why exit does not release a spot before payment succeeds.

### 3. Separate entities, policies, and orchestration

- **Entities** have identity and lifecycle: `Vehicle`, `ParkingSpot`, `ParkingFloor`, `Ticket`, and `Payment`.
- **Policies** are replaceable decisions: `SpotAllocationStrategy` and `FeeStrategy`.
- **Integration boundary** isolates an external effect: `PaymentProcessor`.
- **Orchestration** coordinates a use case: `ParkingLot.park()` and `ParkingLot.unpark()`.
- **Adapters** expose domain use cases at the physical boundary: `EntryGate` and `ExitGate`.

The gate classes intentionally remain thin. A physical gate controller, plate reader, display, or kiosk should call the use case rather than own ticket/fee rules itself.

### 4. Responsibility-by-responsibility code reading guide

Read these files in this order:

1. [`src/domain/enums.js`](./src/domain/enums.js) — finite sets of vehicle, spot, ticket, and payment states.
2. [`src/domain/vehicle.js`](./src/domain/vehicle.js) — common plate/type validation and concrete vehicle constructors.
3. [`src/domain/parking-spot.js`](./src/domain/parking-spot.js) — fit rules plus guarded occupy/release transitions.
4. [`src/domain/parking-floor.js`](./src/domain/parking-floor.js) — owns a validated list of spots and reports floor availability.
5. [`src/domain/ticket.js`](./src/domain/ticket.js) — immutable entry identity plus active/closed lifecycle and payment-attempt history.
6. [`src/strategies/spot-allocation-strategy.js`](./src/strategies/spot-allocation-strategy.js) — allocation policy contract and best-fit implementation.
7. [`src/strategies/fee-strategy.js`](./src/strategies/fee-strategy.js) — fee policy contract and hourly pricing implementation.
8. [`src/services/payment-processor.js`](./src/services/payment-processor.js) — payment contract and a controllable demo/test implementation.
9. [`src/parking-lot.js`](./src/parking-lot.js) — composition root for the use cases, entity registry, validations, and state transitions.
10. [`src/gates/entry-gate.js`](./src/gates/entry-gate.js) and [`src/gates/exit-gate.js`](./src/gates/exit-gate.js) — small adapters.
11. [`test/parking-lot.test.js`](./test/parking-lot.test.js) — examples of the invariants expressed as tests.

#### Why are spots private inside a floor?

`ParkingFloor` returns a copy of its spot array. Callers may inspect the spots, but cannot push/remove spots by mutating the array they received. Each spot also keeps its occupant in a private field, so callers cannot bypass `park()` and `release()` checks.

#### Why is the ticket ID stored separately from the spot?

The printed/QR ticket is a stable claim/check-in identifier; the assigned spot is an internal allocation detail. The ticket captures its spot and floor IDs at entry so the exit path does not rerun allocation and accidentally free another vehicle's space.

#### Why have both gate classes and `ParkingLot`?

`ParkingLot` contains the use-case rules. `EntryGate` and `ExitGate` stand in for entry/exit devices and delegate to the lot. This lets a future mobile app or kiosk call the same application behavior without duplicating pricing or occupancy logic. If the exercise needs no physical boundary, the gate wrappers can be omitted without changing the domain.

### 5. Entry algorithm, step by step

For `S` total spots and `F` floors:

1. `ParkingLot.park(vehicle)` verifies it received a `Vehicle`.
2. It asks the allocation strategy for a spot.
3. `BestFitSpotAllocationStrategy` iterates the vehicle's ordered spot preference (at most three types); for each type, it scans floors and each floor's spots until it finds a free match.
4. The lot verifies the selected spot belongs to this lot, is free, and fits the vehicle. This protects the invariant even if a custom strategy has a bug.
5. It generates an ID and creates an active `Ticket` with the current time.
6. It occupies the spot, stores the ticket in history, and returns it.

The current strategy is `O(S)` worst-case time and `O(1)` extra space (not counting the returned ticket). It optimizes space fit, not walking distance. Floor and spot iteration order determines tie-breaking.

If there is no compatible free spot, the operation throws `ParkingFullError`. It does not create a ticket or mutate occupancy. “Full” here means no compatible spot for this vehicle, even if an incompatible type of space remains vacant.

### 6. Exit algorithm and failure ordering

`ParkingLot.unpark(ticketId, paymentMethod)` follows this order:

1. Resolve the ticket; missing IDs produce `TicketNotFoundError`.
2. Require `ACTIVE`; duplicate exits produce `TicketAlreadyClosedError`.
3. Read the exit time and ask the fee strategy for the amount.
4. Validate that the fee is a non-negative integer number of cents.
5. If the fee is nonzero, call the payment processor and verify the returned payment amount.
6. Record the attempt on the ticket. If it failed, throw `PaymentFailedError` now. The ticket is still active and the spot is still occupied.
7. Find the ticket's exact spot, release its vehicle, close the ticket with the exit time and final fee, and return the payment.

For a zero fee the processor is skipped and `unpark()` returns `null`. The ticket still closes and the spot is released. An invalid payment method is therefore irrelevant for a free exit; a nonzero exit validates it through the processor.

The payment boundary needs extra care in a real system. A processor timeout is ambiguous: the provider may have charged even though the application did not receive confirmation. Do not retry with a new payment blindly. Use a provider idempotency key and reconciliation/status lookup, then release the spot only after a definitive success (or apply a documented manual override).

### 7. Fee calculation examples

Default hourly rates are 200 cents for a motorcycle, 500 for a car, and 1,000 for a truck. `HourlyFeeStrategy` accepts alternative rates and a grace period.

With no grace period, a car's examples are:

| Stay duration | Billable hours | Fee |
| --- | ---: | ---: |
| 0 minutes | 0 | 0 cents |
| 1 minute | 1 | 500 cents |
| 60 minutes | 1 | 500 cents |
| 61 minutes | 2 | 1,000 cents |

With a 15-minute grace period:

| Stay duration | Time after grace | Billable hours | Fee |
| --- | ---: | ---: | ---: |
| 15 minutes | 0 minutes | 0 | 0 cents |
| 16 minutes | 1 minute | 1 | 500 cents |
| 75 minutes | 60 minutes | 1 | 500 cents |
| 76 minutes | 61 minutes | 2 | 1,000 cents |

The exact boundaries matter. The formula is `ceil((elapsed - grace) / 1 hour)` when elapsed is greater than grace; otherwise it is zero. Store money in integer cents, not binary floating-point dollars.

### 8. State model

Ticket state is intentionally small:

```text
                successful payment / free exit
ACTIVE ----------------------------------------------> CLOSED
  |
  +-- failed payment --> ACTIVE (attempt recorded; spot remains occupied)
```

Payment attempts separately have `SUCCESS` or `FAILED` status. Ticket state and payment state should not be collapsed into one enum: a ticket can remain active after one or more failed attempts and later close after success.

### 9. Patterns: use them for a reason

- **Strategy:** `SpotAllocationStrategy` and `FeeStrategy` encapsulate decisions that vary independently. Add an implementation when behavior changes; do not make `ParkingLot` a large collection of `if (strategyName === ...)` branches.
- **Dependency injection:** `ParkingLot` receives strategies, payment processor, clock, and ID generator. Production defaults keep usage simple; tests substitute deterministic dependencies.
- **Adapter/boundary:** `PaymentProcessor` stops vendor SDK types and network-specific behavior from leaking into domain entities.
- **Composition over inheritance:** a lot has a fee strategy and allocation strategy. New pricing behavior does not require making a subclass of the entire lot.
- **Encapsulation:** spot and ticket transitions occur through methods rather than direct edits to their internal state.

JavaScript does not enforce the Strategy/PaymentProcessor base classes as compile-time interfaces. The base methods throw to make missing implementations fail explicitly, and `ParkingLot` validates required method shapes at construction.

### 10. Tests and what each one protects

Run `npm test` from this folder. The tests cover:

- smallest suitable spot and plate normalization;
- vehicle/spot fit rules;
- no compatible capacity without partial state changes;
- rejection of a strategy returning a spot from outside the lot;
- rounded-up billing and successful spot release;
- rejection of invalid fee output before payment or release;
- free grace-period exit without calling payment;
- failed payment recorded without closing/releasing;
- unknown ticket and repeated exit errors;
- exit time earlier than entry.

The clock and ID generators make behavior repeatable: tests do not sleep or depend on real wall-clock time. The mock processor can force failures to check state-transition guarantees.

### 11. What changes in a production / distributed design?

The current code is a learning model, not an actual garage controller or financial system:

- **Persistence:** use a database for spots, occupancy, tickets, and payment attempts. Store timestamps in UTC and define retention/audit requirements.
- **Concurrency:** an in-memory `isAvailable` check is not sufficient across processes. Claim the spot transactionally with a conditional update such as “update only if currently free,” or use a unique active-occupancy constraint. If the claim loses a race, try another candidate.
- **Consistency:** keep the durable spot claim and ticket creation in one transaction. If a separate payment service is involved, use explicit pending/confirmed states and an outbox/reconciliation workflow rather than assuming a database transaction can include an external charge.
- **Idempotency:** repeated entry/exit requests need request IDs or idempotency keys so retries cannot create duplicate tickets or charges.
- **Allocation indexes:** maintain queues/sets of free spots per type/floor and update them atomically with occupancy; otherwise the index may advertise unavailable spaces.
- **Multiple facilities:** make lot/floor/spot identity globally unique or scoped by facility; avoid looking up a ticket in the wrong garage.
- **Observability:** record structured events for ticket issue, payment attempt, successful exit, failed payment, manual override, and occupancy changes.
- **Hardware:** gate sensors and plate readers can fail or emit duplicate events. Separate physical-device event handling from core parking commands and make commands idempotent.
- **Money/payment security:** never store card numbers in this domain model. Delegate payment credentials to a compliant payment provider and store provider references/status only.

### 12. Suggested interview talk track (about 5 minutes)

1. “I’ll clarify vehicle types, spot-fit rules, pricing, and whether state must persist.”
2. List the assumptions and core invariants.
3. Draw the entities and associations, then identify allocation and fee policies as strategies.
4. Walk through entry; call out best-fit and the no-space behavior.
5. Walk through exit; emphasize failed payment does not close the ticket or free the spot.
6. State the `O(S)` scan cost and a type-indexed optimization.
7. Close with the database transaction/idempotency changes needed for multiple servers and real payments.

The interviewer is usually testing your ability to surface hidden requirements, protect invariants, and explain trade-offs—not how many classes you can name.

### 13. Practice extensions

Try each extension by writing a failing test first:

1. Add a `Reservation` with `HELD`, `CONFIRMED`, `EXPIRED`, and `CANCELLED` states. Decide when its spot becomes unavailable.
2. Add charger-equipped spots and an EV charging-session fee strategy.
3. Add a lost-ticket flow. Define identity checks, maximum-charge policy, operator authorization, and audit history.
4. Add a `NearestEntrySpotAllocationStrategy`. Define how distance is represented and how ties are broken.
5. Add a multi-spot allocation for a large vehicle. Make claim/release all-or-nothing.
6. Add a persistence adapter and a test for concurrent attempts to claim one spot.
7. Add payment timeout simulation. Represent “unknown/pending” separately from failed; reconcile before allowing another charge.
