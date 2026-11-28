# Parking Lot LLD in JavaScript

Imagine a big building with many parking spaces. A car arrives, gets a free
space, and receives a ticket. When it leaves, the ticket tells us how long it
stayed and how much it should pay.

This project is that little parking building, written in JavaScript. We will
first understand it like a simple story, then connect the story to the names
you may hear in an LLD interview.

## Run it

Requires Node.js 20 or later. No extra packages are needed.

```bash
cd parking-lot
npm test
npm start
```

`npm start` parks a car, prints its ticket and spot, then simulates payment and
the car leaving.

## The story

1. A car drives to the entrance.
2. The parking lot helper looks for a space that fits the car.
3. The car parks there and gets a ticket with its entry time.
4. Later, the driver shows the ticket at the exit.
5. The lot works out the fee and asks the payment helper to collect it.
6. If payment works, the ticket closes and the space becomes free again.
7. If payment fails, the ticket stays open and the car keeps its space.

That is the main idea. The rest of the code gives each little job to a
different class so one giant class does not have to do everything.

## Our pretend parking rules

Real parking lots have different rules. For this lesson, we choose these:

- We have motorcycles, cars, and trucks.
- A motorcycle can use a motorcycle, compact, or large space.
- A car can use a compact or large space.
- A truck can use only a large space.
- We try the smallest space that fits. For example, a car tries compact before
  large.
- One vehicle uses one space.
- A car pays 500 cents for each billable hour. Even 61 minutes counts as two
  hours. The other vehicle prices are in the code.
- A free grace period can be set. If the stay is within that period, there is
  no fee.
- The example payment helper pretends payments succeed. It does not charge
  real money.
- Everything is kept in memory. Restarting the program forgets the tickets
  and parked cars.

In an interview, say these are assumptions and ask whether the interviewer
wants different rules.

## Meet the characters

Think of the system as a small team. Each character has one main job.

| Code character | In our story | Its job |
| --- | --- | --- |
| `Vehicle` | The visitor's car or motorcycle | Remembers the plate and vehicle type. |
| `ParkingSpot` | One numbered parking space | Knows its size and whether a vehicle is parked there. |
| `ParkingFloor` | One level of the building | Holds that floor's parking spaces. |
| `Ticket` | The visitor's claim card | Remembers who parked, where, and when. |
| `ParkingLot` | The building manager | Coordinates parking, tickets, fees, payment, and exit. |
| `BestFitSpotAllocationStrategy` | The space-finder helper | Chooses a suitable free space. |
| `HourlyFeeStrategy` | The fee calculator | Calculates the cost of the stay. |
| `PaymentProcessor` | The payment-machine plug | Gives the lot one way to ask for payment. |
| `Payment` | A payment receipt | Records amount, method, result, and time. |

Physical doors, cameras, and gate controllers are outside this small program.
They can call `ParkingLot.park()` and `ParkingLot.unpark()` directly.

### The most important rule: protect the spaces

A parking space is like a toy box with a careful gatekeeper. People can ask
the spot to `park(vehicle)` or `release(vehicle)`, but they cannot secretly
change its private “occupied” note.

The spot checks:

- Does this kind of vehicle fit?
- Is the space already taken?
- Is the vehicle being released the same one that parked here?

This keeps the parking lot from accidentally putting two cars in one space or
freeing the wrong space.

## What happens when a car arrives?

```text
Driver -> ParkingLot -> Spot finder
             |
             +-> pick a free matching spot
             +-> make a ticket
             +-> park the car
             +-> return the ticket
```

In regular words:

1. The caller asks `ParkingLot` to park the car.
2. `ParkingLot` asks the spot-finder helper to find a space.
3. The helper checks the preferred size first. A car tries compact spaces,
   then large spaces.
4. The lot checks that the helper returned a real, free space belonging to
   this lot.
5. The lot makes a ticket with a unique ID and the current time.
6. The spot records the car, and the ticket is saved.

If no space fits, the lot says “no suitable space” and does not make a ticket
or change any space.

## What happens when the car leaves?

```text
Driver -> ParkingLot -> Fee calculator
             |
             +-> Payment helper (if fee > 0)
             +-> close ticket and free its spot on success
```

1. The caller gives the ticket ID to `ParkingLot`.
2. The lot checks that the ticket exists and is still open.
3. The fee calculator works out the price.
4. If money is due, the lot asks the payment helper to collect it.
5. If payment succeeds, the lot closes the ticket and frees that ticket's
   exact space.
6. If payment fails, the attempt is recorded, but the ticket stays open and
   the space stays occupied.

Why not free the space before taking payment? Because then another car could
take it while the first driver's exit is still unpaid.

If the fee is zero, payment is skipped, the ticket closes, and the space is
freed. In that case `unpark()` returns `null` because there was no payment
receipt.

## UML diagrams: class structure and request flow

UML is a way to draw a system before or while we code it. In an interview,
these two diagrams answer different questions:

- **Class diagram:** What are the main classes, what does each one know, and
  how are they connected?
- **Sequence diagram:** For one request, which object talks to which object,
  and in what order?

Draw the class diagram first to explain the shape of the design. Then draw
the entry and exit sequence diagrams to prove that the important use cases
work.

### Class diagram: the system's map

Read each class box as a little card:

- The top is the class name.
- The middle lists important data it remembers.
- The bottom lists important actions it can perform.
- `+` means public: another object may call it.
- `-` means private: other objects should not edit it directly.

```mermaid
classDiagram
  class ParkingLot {
    -floors: ParkingFloor[]
    -tickets: Map
    -spotsById: Map
    +spotAllocationStrategy: SpotAllocationStrategy
    +feeStrategy: FeeStrategy
    +paymentProcessor: PaymentProcessor
    +clock: Function
    +idGenerator: Function
    +park(vehicle): Ticket
    +unpark(ticketId, paymentMethod): Payment or null
    +getTicket(ticketId): Ticket or null
    +getAvailability(): Availability
  }
  class ParkingFloor {
    +id: string
    -spots: ParkingSpot[]
    +getSpots(): ParkingSpot[]
    +getAvailability(): Availability
  }
  class ParkingSpot {
    +id: string
    +type: SpotType
    +floorId: string
    -currentVehicle: OptionalVehicle
    +isAvailable: boolean
    +canFit(vehicle): boolean
    +park(vehicle): void
    +release(vehicle): void
  }
  class Vehicle {
    +licensePlate: string
    +type: VehicleType
  }
  class Motorcycle
  class Car
  class Truck
  class Ticket {
    +id: string
    +vehicle: Vehicle
    +spotId: string
    +floorId: string
    +issuedAt: Date
    +status: TicketStatus
    +closedAt: Date or null
    +totalFeeCents: number or null
    -payments: Payment[]
    +addPayment(payment): void
    +close(exitAt, feeCents): void
  }
  class Payment {
    +id: string
    +amountCents: number
    +method: PaymentMethod
    +status: PaymentStatus
    +createdAt: Date
  }
  class SpotAllocationStrategy {
    <<interface>>
    +findSpot(floors, vehicle): ParkingSpot or null
  }
  class BestFitSpotAllocationStrategy
  class FeeStrategy {
    <<interface>>
    +calculateFee(ticket, exitAt): number
  }
  class HourlyFeeStrategy
  class PaymentProcessor {
    <<interface>>
    +process(amountCents, method): Payment
  }
  class MockPaymentProcessor
  class TicketStatus {
    <<enumeration>>
    ACTIVE
    CLOSED
  }
  class PaymentStatus {
    <<enumeration>>
    SUCCESS
    FAILED
  }

  ParkingLot "1" o-- "0..*" ParkingFloor : configured floors
  ParkingFloor "1" *-- "0..*" ParkingSpot : contains
  ParkingLot "1" o-- "0..*" Ticket : ticket history
  ParkingSpot "1" --> "0..1" Vehicle : current occupant
  Ticket "0..*" --> "1" Vehicle : vehicle for visit
  Ticket "0..*" --> "1" ParkingSpot : spotId reference
  Ticket "1" *-- "0..*" Payment : payment attempts
  ParkingLot --> SpotAllocationStrategy : asks to find a spot
  ParkingLot --> FeeStrategy : asks for a fee
  ParkingLot --> PaymentProcessor : asks for payment
  Vehicle <|-- Motorcycle
  Vehicle <|-- Car
  Vehicle <|-- Truck
  BestFitSpotAllocationStrategy ..|> SpotAllocationStrategy
  HourlyFeeStrategy ..|> FeeStrategy
  MockPaymentProcessor ..|> PaymentProcessor
```

#### First, understand the line endings and numbers

The number written near a class tells how many objects at that end can be
connected:

| UML number | Plain meaning | Example |
| --- | --- | --- |
| `1` | Exactly one | Every ticket belongs to one vehicle. |
| `0..1` | None or one | A spot is empty, or has one vehicle. |
| `0..*` | None, one, or many | A lot can have zero or many tickets in its history. |
| `*` | Many; shorthand for `0..*` in some diagrams | Many visits may have tickets for a vehicle. |

The two labels on a relationship must be read together. For example:

```text
ParkingFloor "1" *-- "0..*" ParkingSpot
```

means one floor contains zero or many spots, and each of those spots belongs
to one floor. The `*--` diamond is on the container (`ParkingFloor`) side.

#### What do the different arrows mean?

- `A --> B` — A knows about or uses B. Example: `ParkingLot` calls its spot
  allocation strategy.
- `A o-- B` — A keeps a group of B objects, but the diagram does not claim
  that B's whole lifetime must be controlled by A. This is aggregation.
- `A *-- B` — B is treated as a part inside A. This is composition.
- `Base <|-- Child` — Child is a more specific kind of Base. For example, a
  `Car` is a `Vehicle`.
- The arrow points toward the class being used or inherited from.

UML is a communication tool, not a law of physics. The important interview
skill is to explain what each line means in *your* design and keep the drawing
consistent with your code.

#### Now read the diagram relationship by relationship

1. **`ParkingLot` and `ParkingFloor`**

   The lot keeps a list of floors. It asks floors for their spots when it
   needs to find availability. A single building can have many floors.

2. **`ParkingFloor` and `ParkingSpot`**

   A floor keeps the spots on that floor. This is a whole/part relationship:
   when we talk about a floor's layout, its spots are the parts of that
   layout. Each spot also remembers its `floorId`.

3. **`ParkingSpot` and `Vehicle`**

   A spot has zero or one current occupant. The vehicle is not permanently a
   child of the spot: it is present only while parked. `ParkingSpot` owns the
   rules for whether a vehicle fits and whether it can be parked or released.

4. **`ParkingLot` and `Ticket`**

   The lot keeps ticket history in a map, indexed by ticket ID. Tickets are
   not thrown away at exit; a closed ticket still records what happened.

5. **`Ticket`, `Vehicle`, and `ParkingSpot`**

   A ticket remembers the vehicle and stores `spotId` and `floorId`. At exit,
   those IDs lead back to the exact spot that was assigned at entry. The lot
   must not run the spot-finder again at exit: that could select and free a
   different car's space.

   In code, `Ticket` has a vehicle object but only string IDs for its spot and
   floor. UML draws the spot relationship to explain the real-world link; the
   label `spotId reference` reminds us that the code stores an ID, not a
   direct `ParkingSpot` object.

6. **`Ticket` and `Payment`**

   One ticket may have zero or many payment attempts. A failed payment is
   still recorded. A later successful attempt can close the same ticket.
   That is why ticket state (`ACTIVE`/`CLOSED`) and payment state
   (`FAILED`/`SUCCESS`) are separate.

7. **The caller and `ParkingLot`**

   The caller could be a gate controller, kiosk, or web API. It calls
   `ParkingLot`; the caller does not choose spaces, calculate prices, or own
   ticket state. This project leaves those outer adapters out to keep the core
   flow small.

8. **`ParkingLot` and the three helper contracts**

   The lot uses a spot strategy, a fee strategy, and a payment processor. It
   tells each helper *what job* it needs done, without needing to know every
   internal step.

9. **Vehicle inheritance**

   `Motorcycle`, `Car`, and `Truck` are specialized `Vehicle` classes. They
   share plate/type validation but set their own vehicle type.

#### Are these interfaces real JavaScript classes?

No. `SpotAllocationStrategy`, `FeeStrategy`, and `PaymentProcessor` are
contracts shown in UML, not classes in the JavaScript code. JavaScript does
not have a built-in `interface` keyword. The concrete helpers simply provide
the expected methods:

- The spot finder has `findSpot(floors, vehicle)`.
- The fee calculator has `calculateFee(ticket, exitAt)`.
- The payment helper has `process(amountCents, method)`.

`ParkingLot` checks for these methods when the helpers are supplied. This is
called duck typing: if an object has the method the lot needs, the lot can use
it. The dotted UML arrows mean “this class fulfills this contract”; they do
not mean JavaScript inheritance.

#### What does this diagram not mean?

- It does not show every constructor, validation error, or line of code.
- It does not model physical gate hardware or its controller.
- It does not mean the payment processor owns a bank account or stores card
  details.
- It does not promise that this in-memory design is safe across many servers.

An interview class diagram should show important responsibilities and
relationships. Keep it readable; do not draw every getter/setter.

### Sequence diagram 1: a vehicle enters

A sequence diagram reads from **top to bottom**. Each vertical column is one
participant. A horizontal arrow means “this participant sends a request to
that participant.”

```mermaid
sequenceDiagram
  actor Driver
  participant Lot as ParkingLot
  participant Allocator as BestFitSpotAllocationStrategy
  participant Floor as ParkingFloor
  participant Spot as ParkingSpot
  participant Ticket

  Driver->>Lot: park(vehicle)
  Lot->>Lot: validate Vehicle
  Lot->>Allocator: findSpot(floors, vehicle)
  loop Try preferred spot types, then floors
    Allocator->>Floor: getSpots()
    Floor-->>Allocator: list of spot references
    Note over Allocator,Spot: Choose first available spot of preferred type
  end
  Allocator-->>Lot: selected spot (or null)
  alt no compatible free spot
    Lot-->>Driver: ParkingFullError
  else a compatible spot is found
    Lot->>Lot: verify spot belongs to lot, is free, and fits
    Lot->>Lot: generate ticket ID and read clock
    Lot->>Ticket: create ACTIVE ticket
    Lot->>Spot: park(vehicle)
    Spot-->>Lot: vehicle is now occupant
    Lot->>Lot: save ticket in ticket map
    Lot-->>Driver: Ticket
  end
```

#### Explain the entry diagram like an interviewer

1. The caller asks the lot for a ticket. In a real app, a gate controller or
   API could be that caller.
2. The lot validates the vehicle and calls the allocation strategy.
3. The best-fit strategy tries the vehicle's preferred spot types. For a car,
   it looks for compact before large.
4. The strategy reads spots from each floor and returns a candidate, or
   `null`.
5. The lot checks the candidate again. This is a safety check: even a
   replaceable strategy must not be allowed to return an occupied spot, an
   incompatible spot, or a spot from another lot.
6. The lot creates a ticket, parks the vehicle, stores the ticket, and returns
   it to the caller.
7. If no compatible spot exists, the flow stops with `ParkingFullError`.
   No ticket is stored and no spot changes.

The strategy checks in deterministic order. If there are `S` total spots,
the worst-case search time is `O(S)`. A later optimization could keep free
spots in sets grouped by spot type and floor.

### Sequence diagram 2: a vehicle exits

This diagram includes the important failure path. Payment must succeed before
the spot is released.

```mermaid
sequenceDiagram
  actor Driver
  participant Lot as ParkingLot
  participant Fee as HourlyFeeStrategy
  participant Pay as PaymentProcessor
  participant Ticket
  participant Spot as ParkingSpot

  Driver->>Lot: unpark(ticketId, paymentMethod)
  Lot->>Lot: look up ticket
  alt ticket is missing
    Lot-->>Driver: TicketNotFoundError
  else ticket is already CLOSED
    Lot-->>Driver: TicketAlreadyClosedError
  else ticket is ACTIVE
    Lot->>Fee: calculateFee(ticket, exitAt)
    Fee-->>Lot: feeCents
    alt fee is zero
      Lot->>Spot: release(ticket.vehicle)
      Lot->>Ticket: close(exitAt, 0)
      Lot-->>Driver: null (no payment required; exit allowed)
    else fee is greater than zero
      Lot->>Pay: process(feeCents, paymentMethod)
      Pay-->>Lot: Payment result
      Lot->>Ticket: addPayment(payment)
      alt payment FAILED
        Note over Lot,Spot: Do not close ticket; do not release spot
        Lot-->>Driver: PaymentFailedError; try again
      else payment SUCCESS
        Lot->>Spot: release(ticket.vehicle)
        Lot->>Ticket: close(exitAt, feeCents)
        Lot-->>Driver: successful Payment; exit allowed
      end
    end
  end
```

#### Explain the exit diagram like an interviewer

1. The lot finds the ticket and checks that it is still active. Unknown and
   already-closed tickets stop before payment.
2. The fee strategy calculates a non-negative integer amount in cents.
3. If the fee is zero, the lot skips the payment processor, releases the
   ticket's exact spot, and closes the ticket.
4. If money is due, the lot asks the payment processor to collect it and
   records the attempt on the ticket.
5. If payment fails, the lot throws `PaymentFailedError`. The ticket remains
   active and the spot remains occupied.
6. Only after successful payment does the lot release the spot and close the
   ticket.

**Important interview point:** payment is an external side effect. A real
processor might charge the customer and then time out before sending a
response. Production code needs idempotency keys and payment reconciliation;
it must not blindly retry and charge twice.

### How to draw these diagrams in an interview

1. Start with the class diagram: entities first (`ParkingLot`, `Floor`,
   `Spot`, `Vehicle`, `Ticket`, `Payment`).
2. Add the policy helpers (`SpotAllocationStrategy`, `FeeStrategy`) and
   payment boundary.
3. Add multiplicities and explain who owns each piece of state.
4. Draw the entry sequence. Include the “no spot” branch.
5. Draw the exit sequence. Include failed payment and duplicate ticket
   branches.
6. Point to the invariants: a spot has at most one vehicle, and payment
   failure cannot free the spot.

The diagrams are not decoration. They help the interviewer see that the
relationships, method responsibilities, and failure behavior all agree.

## Patterns and ideas, like LEGO

Some of these are named design patterns. Some are helpful design ideas. They
are not all the same kind of thing.

### 1. Strategy pattern: swap the helper, keep the manager

Imagine asking one friend to find a parking spot and another friend to
calculate the bill. If the rules change, we can give the lot a different
friend without rebuilding the lot.

- `BestFitSpotAllocationStrategy` is the current spot-finding helper.
- `HourlyFeeStrategy` is the current fee-calculating helper.
- A future `NearestGateSpotStrategy` could prefer spots near the door.
- A future `WeekendFeeStrategy` could calculate a different price.

The manager (`ParkingLot`) asks the helper to do its job. It does not need to
know all the little details of how that helper makes its choice.

**Interview words:** “Spot allocation and fee calculation are policies that
can change independently, so I used the Strategy pattern.”

### 2. Dependency injection: give the manager its tools

Instead of the manager building every tool itself, we hand it the helpers
when we create the lot:

```js
const lot = new ParkingLot({
  floors,
  spotAllocationStrategy: new BestFitSpotAllocationStrategy(),
  feeStrategy: new HourlyFeeStrategy(),
  paymentProcessor: new MockPaymentProcessor(),
});
```

It is like giving a child a pencil, paper, and crayons before asking them to
draw. We can hand the lot a pretend payment machine in tests and a real
payment connection in a real app.

**Interview words:** “Dependencies are injected, so policies and external
services are replaceable and easy to test.”

### 3. Payment boundary / adapter: use one familiar plug

The lot talks to a `PaymentProcessor` using one simple request:
“Please collect this many cents using this method.”

The real payment company may have complicated rules, but those details should
stay behind this plug. The example uses `MockPaymentProcessor`, which pretends
to take payment.

**Interview words:** “The payment integration is behind an interface so
vendor-specific code does not leak into the parking domain.”

### 4. Encapsulation: the spot has a gatekeeper

The spot keeps its occupied state private. A caller cannot just write
“this spot is free” whenever it wants. It must ask the spot to `park()` or
`release()`, and the spot checks whether the request is allowed.

**Interview words:** “Entities protect their own invariants through methods.”

### 5. Composition: build the garage with LEGO pieces

A parking lot **has** floors. A floor **has** spots. The lot **has** a fee
helper and a spot-finding helper.

We combine small pieces instead of making one enormous class that does every
job.

**Interview words:** “The design favors composition over inheritance.”

### Is there a Singleton?

No. A Singleton would try to allow only one `ParkingLot` object in the whole
program. But a real company can own many garages, and tests need to make
separate pretend garages. So we can create multiple lots:

```js
const downtownLot = new ParkingLot({ name: 'Downtown', floors: [] });
const airportLot = new ParkingLot({ name: 'Airport', floors: [] });
```

Also, Node.js remembering a loaded file after `require()` is module caching.
That is not the Singleton pattern for `ParkingLot`.

### Are Factory or Observer patterns used?

No. We do not need them for the current rules. A factory could be useful if
vehicle creation became complicated. An observer could notify displays when
availability changes. We should add patterns when they solve a real problem,
not just to collect pattern names.

## Reading the code

Read in this order; each file introduces a small piece used by the next one.

1. [`src/domain/enums.js`](./src/domain/enums.js) — the allowed names for
   vehicle types, spot types, ticket states, and payment states.
2. [`src/domain/vehicle.js`](./src/domain/vehicle.js) — creates a motorcycle,
   car, or truck and remembers its number plate.
3. [`src/domain/parking-spot.js`](./src/domain/parking-spot.js) — decides
   which vehicles fit and guards parking/unparking.
4. [`src/domain/parking-floor.js`](./src/domain/parking-floor.js) — keeps the
   spots on one floor and counts free ones.
5. [`src/domain/ticket.js`](./src/domain/ticket.js) — remembers the parking
   visit and whether it is still active.
6. [`src/strategies/spot-allocation-strategy.js`](./src/strategies/spot-allocation-strategy.js)
   — finds a suitable free spot.
7. [`src/strategies/fee-strategy.js`](./src/strategies/fee-strategy.js) —
   calculates the parking price.
8. [`src/services/payment-processor.js`](./src/services/payment-processor.js)
   — pretends to collect the money.
9. [`src/parking-lot.js`](./src/parking-lot.js) — coordinates the arrival and
   departure stories.
10. [`src/demo.js`](./src/demo.js) — watch the whole story run.
11. [`test/parking-lot.test.js`](./test/parking-lot.test.js) — see little
    checks that make sure the rules keep working.

## How much does parking cost?

Money is stored as whole cents, not decimal dollars. That avoids tiny rounding
mistakes computers can make with decimal numbers.

The default car price is 500 cents per hour. We round up:

| Car stays for | Hours we charge | Price |
| --- | ---: | ---: |
| 0 minutes | 0 | 0 cents |
| 1 minute | 1 | 500 cents |
| 60 minutes | 1 | 500 cents |
| 61 minutes | 2 | 1,000 cents |

If the grace period is 15 minutes, the first 15 minutes are free. After that,
we round up the remaining time. For example, 16 minutes total means one
billable hour.

To customize prices, pass the rates first and the grace period second:

```js
const rates = { MOTORCYCLE: 200, CAR: 500, TRUCK: 1000 };
const feeStrategy = new HourlyFeeStrategy(rates, 15);
```

The calculation lives in `HourlyFeeStrategy`, not in the caller or the vehicle.
That way, the price rule has one home.

## Rules the program promises to keep

Think of these as promises the manager must never break:

1. Two vehicles cannot use the same spot at the same time.
2. A vehicle only goes in a spot that fits it.
3. A ticket remembers the exact spot used at entry.
4. A closed ticket cannot be used to leave a second time.
5. If payment fails, the ticket stays open and the spot stays occupied.
6. If payment succeeds, the ticket closes and its spot becomes free.
7. Each parking ticket has its own ID.

In engineering, these promises are called **invariants**. The tests check
that the program keeps them.

## A few bigger-kid interview answers

After you understand the story, these are the grown-up words to use in an
interview:

**What if no spot fits?** The lot throws `ParkingFullError`. “Full” means no
compatible free spot, even if some other kind of spot is empty.

**How fast is spot finding?** It may look at every spot once. If there are
`S` spots, the worst case is `O(S)` time and `O(1)` extra space.

**Why does the ticket store a spot ID?** At exit, we must free the original
spot. We must not search for a new spot and accidentally free somebody
else's space.

**Why is the payment failure case important?** The system must not mark the
car as gone if payment did not succeed. The failed attempt is saved, the
ticket stays active, and the spot stays taken.

**Can two servers safely use this code at once?** Not as written. The example
keeps everything in one process. A real multi-server system needs a database
transaction or conditional update so two servers cannot both claim one
space.

**What if a payment request times out?** We may not know whether the bank
took the money. A real system needs an idempotency key and a way to check the
payment result before trying again.

## Do I need to write all this code in an interview?

**Usually, no.** This repository is a complete learning project. It includes
separate files, validations, injectable clocks and ID generators, payment
classes, and tests. In a timed interview, the interviewer is usually more
interested in your design and the important behavior than in watching you
type every supporting line.

Do ask what level of implementation they expect. If they say “just design it,”
focus on requirements, UML, APIs, and trade-offs. If they say “implement the
core,” write the main classes and flows below. If it is a take-home project,
then a fuller implementation and tests are normally appropriate.

### A practical 45-minute plan

| Time | What to do |
| --- | --- |
| 0–5 min | Ask about vehicle types, spot sizes, billing, reservations, and scale. State assumptions. |
| 5–12 min | Draw the class diagram. Explain the important relationships and invariants. |
| 12–17 min | Draw entry and exit sequence diagrams, including no-space and failed-payment cases. |
| 17–35 min | Implement the core entities and `park` / `unpark` flows. Keep the code small. |
| 35–45 min | Walk through edge cases, complexity, concurrency, and tests. |

Use the time as a guide, not a stopwatch. If the interviewer gives you 30 or
60 minutes, adjust the depth and ask which part they want you to code.

### The two pieces of logic you should be able to write

This is **interview pseudocode**, not another file to run. It leaves out
constructor validation and the details of generating IDs so you can focus on
the important decisions:

```text
park(vehicle):
    spot = spotFinder.findSpot(floors, vehicle)
    if spot does not exist:
        report "no compatible space"

    ticket = new Ticket(vehicle, spot, currentTime)
    spot.park(vehicle)
    tickets[ticket.id] = ticket
    return ticket
```

```text
unpark(ticketId, paymentMethod):
    ticket = tickets[ticketId]
    if ticket does not exist or is already closed:
        reject the request

    fee = feeCalculator.calculate(ticket, currentTime)
    if fee > 0:
        payment = paymentProcessor.pay(fee, paymentMethod)
        if payment failed:
            keep ticket active and keep spot occupied
            reject the exit

    spot = find the exact spot recorded on the ticket
    spot.release(ticket.vehicle)
    ticket.close(currentTime, fee)
```

When coding, say what each part protects:

- The spot finder never invents capacity: it returns a compatible free spot or
  nothing.
- A ticket records the spot selected at entry, so exit frees that same spot.
- Failed payment does not close the ticket or free the spot.
- Repeating an exit does not close the same ticket twice.

### What to implement, and what to explain

**Usually implement these first:**

1. The vehicle and spot types, with a clear compatibility rule.
2. `ParkingSpot.park()` and `ParkingSpot.release()`.
3. A spot-finding method that prefers the smallest suitable spot.
4. A ticket with entry time and active/closed state.
5. `ParkingLot.park()` and `ParkingLot.unpark()`.
6. Fee calculation and the rule that failed payment keeps the spot occupied.

**Usually explain rather than fully code unless asked:**

- Every custom error class and every input validation.
- A separate file and export for every class.
- A real bank/payment SDK integration.
- A database, migrations, caches, and distributed locks.
- Every single test case and the demo application.

Still mention how you would handle these. For example: “In production, I’d
claim a spot using a database transaction so two servers cannot reserve it at
the same time.”

### How to keep interview code small without making it careless

- Start with one `ParkingLot` class and small `Vehicle`, `ParkingSpot`, and
  `Ticket` models. Add a separate strategy only when the policy can vary.
- Write the happy path first, then add the two important failures: no
  compatible spot and failed payment.
- Keep money in integer cents.
- Keep the spot-allocation and fee rules in named methods so they are easy to
  replace or discuss.
- Do not write getters, setters, or a class for every noun if they add no
  behavior.
- Do not remove the key invariants just to save typing.

The best interview answer is not “I typed the whole repository.” It is “I
clarified the rules, chose a design, implemented the core flow, and explained
how I would make it safe and scalable.”

## What this small lesson does not do

The code is a learning example, not a finished real-world garage:

- It forgets everything when the program stops.
- It does not control real gates, cameras, or sensors.
- It does not reserve spots ahead of time.
- Its payment machine does not take real money.
- It is not safe for multiple app servers trying to park cars at once.

These are good interview follow-up questions. For example, a real version
would save spots and tickets in a database, make a spot claim atomic, and
protect payment retries from charging twice.

## Try a small change

After the current story makes sense, try one of these:

- Add a bicycle and decide which spaces can fit it.
- Add a rule that lets motorcycles share one large spot.
- Add an electric-car spot with a charger.
- Add a reservation ticket that expires after 10 minutes.
- Make a new strategy that prefers spaces near the entrance.

Start by writing a test that describes the new rule. Then make the smallest
code change that makes the test pass.

## A short interview story to remember

“A driver enters. The lot asks a strategy to find a compatible free spot and
creates a ticket. At exit, the lot checks that ticket, calculates a fee, and
asks a payment processor to collect it. Only after successful payment does it
close the ticket and free the exact spot. Spot selection and fee calculation
are strategies, which can be swapped without rewriting the lot. In
production, I would persist state and claim spots atomically so multiple
servers cannot assign the same space.”
