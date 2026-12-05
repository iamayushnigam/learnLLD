# Complete LLD Interview Preparation – All 6 Concepts in Depth

The screenshot shows six topics under **LLD Interview Tips**. These six concepts are actually connected. They form an end-to-end process for solving Low-Level Design and Machine Coding interview problems.

We'll use examples from the Parking Lot system throughout the lesson, and occasionally use an e-commerce system because it is also relevant to real-world backend development.

The six topics are:

1. How to approach Object-Oriented Design (OOD) interviews.
2. How to approach Machine Coding interviews.
3. How to identify entities and model relationships.
4. How to write clean code.
5. How to choose design patterns.
6. How to handle concurrency scenarios.

By the end, you should be able to take a problem statement such as:

> Design a parking lot that supports multiple floors, vehicle types, entry/exit gates, tickets, and payments.

And independently turn it into a well-structured, extensible implementation.

---

# 1. How to approach OOD interviews

## 1.1 First understand what OOD actually means

OOD stands for **Object-Oriented Design**.

It means converting a real-world problem into software objects that collaborate with each other to achieve some functionality.

Let's take a simple example.

You are asked to design an e-commerce application.

What entities can you identify?

- User
- Product
- Cart
- CartItem
- Order
- Payment
- PaymentMethod
- Inventory

These entities represent concepts from the problem domain.

But simply creating classes for these nouns is not enough.

You must determine:

- What responsibility does each object have?
- What data does it own?
- What operations can it perform?
- Which other objects does it interact with?
- How are objects related?
- How will the system handle changing requirements?

This is the actual purpose of OOD.

### A simple comparison

#### Poor OOD: One massive class

```js
class ParkingLot {
  addVehicle() {}
  removeVehicle() {}
  generateTicket() {}
  calculateFee() {}
  processPayment() {}
  updateDisplay() {}
  openGate() {}
  sendNotification() {}
}
```

One class handles almost everything. It becomes difficult to maintain, test and extend.

#### Better OOD: Multiple collaborating objects

```text
ParkingLot
ParkingFloor
ParkingSpot
Vehicle
ParkingTicket
EntryService
ExitService
PricingStrategy
PaymentService
```

Each object has a meaningful responsibility, and services coordinate the business workflows.

The key difference:

**Procedural thinking:** What functions do I need?

**Object-oriented thinking:** What objects should exist, what responsibilities should they own, and how should they collaborate?

You still write functions in OOP, but you organize them around concepts and responsibilities.

## 1.2 What does the interviewer expect?

Suppose an interviewer asks:

> Design a Parking Lot.

They are not necessarily expecting you to implement every single feature.

They want to evaluate whether you can:

| Evaluation area | What the interviewer checks |
|---|---|
| Requirement clarification | Can you identify ambiguity? |
| Object modeling | Can you identify suitable objects? |
| Relationships | Can you correctly model associations and ownership? |
| Encapsulation | Can you protect object state? |
| Abstraction | Can you hide implementation details? |
| SOLID | Can you separate responsibilities? |
| Design patterns | Can you select suitable patterns? |
| Extensibility | Can the system accommodate new requirements? |
| Trade-offs | Can you explain why you chose one design over another? |

For an SDE-2 interview, I would pay particular attention to the last three.

Anyone can create a `Car` class and a `ParkingSpot` class.

The more interesting question is:

**What happens when tomorrow the parking lot supports EV charging, reservations, different pricing models and multiple entry gates?**

Your design should make those changes reasonably manageable without introducing unnecessary complexity today.

## 1.3 The correct OOD interview workflow

Follow this sequence whenever you receive an OOD problem.

```text
1. Understand requirements
   Clarify functionality, constraints and assumptions.

2. Identify use cases
   Determine what users and external systems need to do.

3. Identify entities
   Extract domain concepts and their responsibilities.

4. Model relationships
   Determine association, composition, aggregation and inheritance.

5. Define classes and contracts
   Specify properties, methods and invariants.

6. Design interactions
   Explain how objects collaborate in important workflows.

7. Apply design principles and patterns
   Introduce abstractions where actual change or complexity requires them.

8. Discuss edge cases and extensibility
   Cover failures, concurrency and future requirements.
```

Let's understand each step.

### Step 1: Understand the requirements

Never immediately start writing classes.

Suppose the interviewer says:

> Design a Parking Lot.

This is incomplete.

Ask meaningful questions:

- Will there be multiple floors?
- Will different types of vehicles be supported?
- Can a truck occupy a compact spot?
- Can a car use a large spot?
- Can there be multiple entry gates?
- How is parking allocated?
- Is billing hourly or fixed?
- Are reservations supported?
- Can a parking spot go under maintenance?

Why are these questions important?

Because they affect your design.

For example:

If there is only one vehicle type, you may not need an elaborate compatibility policy.

If there are multiple vehicle types and spot types, you need a way to represent compatibility.

If allocation is based on distance, your allocation strategy needs access to location information.

**Important:** Ask only questions that influence behavior, object modeling, constraints or architecture. Don't waste interview time asking trivial questions.

### Step 2: Identify use cases

A use case describes something the system must accomplish.

For Parking Lot:

| Actor | Use case |
|---|---|
| Driver | Park vehicle |
| Driver | Pay parking fee |
| Driver | Exit parking lot |
| Admin | Add parking floor |
| Admin | Add/remove parking spot |
| System | Generate parking ticket |
| System | Display available spots |
| System | Calculate parking fee |

Why do we identify use cases before classes?

Because use cases tell us what behavior needs to be supported.

For example:

**Park vehicle** reveals the need for:

- Vehicle identification.
- Spot allocation.
- Ticket creation.
- Spot reservation.

**Exit parking lot** reveals the need for:

- Ticket validation.
- Fee calculation.
- Payment.
- Ticket closure.
- Spot release.

This is how requirements lead to objects.

### Step 3: Identify responsibilities

This is where OOD thinking starts becoming important.

For example:

| Object | Responsibility |
|---|---|
| Vehicle | Store vehicle identity and type |
| ParkingSpot | Control its occupancy state |
| ParkingFloor | Organize parking spots |
| ParkingTicket | Represent a parking session |
| SpotAllocator | Allocate an available compatible spot |
| PricingStrategy | Calculate parking charges |
| PaymentService | Coordinate payments |
| EntryService | Coordinate entry operations |
| ExitService | Coordinate exit operations |

Don't ask only:

> What classes do I need?

Ask:

**Who should be responsible for this operation?**

Example:

Who should calculate the parking amount?

Options:

- ParkingSpot
- Vehicle
- ParkingTicket
- PricingStrategy

`PricingStrategy` is the best choice because pricing is a separate business rule that can change independently.

### Step 4: Define object interactions

Classes do not exist independently.

They collaborate.

For example, when a car enters:

```text
Driver
  |
  v
EntryGate
  |
  v
EntryService
  |
  +------> Vehicle
  |
  +------> SpotAllocator
  |             |
  |             v
  |         ParkingSpot
  |
  +------> TicketRepository
                |
                v
           ParkingTicket
```

This interaction is more important than simply listing classes.

The interviewer wants to understand how the system works.

### Step 5: Discuss extensibility

Suppose the interviewer says:

> Now add electric vehicle charging.

Think about the existing design.

Would you add all of these properties to every parking spot?

```js
class ParkingSpot {
    constructor() {
        this.isCharging = false;
        this.chargingPower = 0;
        this.chargingPrice = 0;
        this.chargingConnector = null;
    }
}
```

Probably not.

Instead, consider adding a specialized charging capability or a separate charging-station model.

This keeps unrelated responsibilities separated.

The underlying skill is identifying the **axis of change**: which part of the system is likely to evolve independently?

---

# 2. How to approach Machine Coding interviews

This is closely related to OOD, but it is not the same thing.

## 2.1 OOD vs Machine Coding

This distinction is extremely important.

| OOD interview | Machine Coding interview |
|---|---|
| Primarily evaluates design | Evaluates design and working implementation |
| Focuses on classes and relationships | Focuses on executable code |
| Diagrams may be sufficient | Code is the main deliverable |
| Pseudocode may be acceptable | Functional behavior is expected |
| Discusses extensibility | Demonstrates extensibility through implementation |
| May not need a complete application | Usually expects a runnable solution |

Imagine two interview questions.

**OOD question:**

> Design an elevator management system.

You may be asked to create:

- Elevator
- Floor
- ElevatorController
- Request
- SchedulingStrategy

You explain their interactions, responsibilities and trade-offs.

**Machine coding question:**

> Implement a working Parking Lot system in 90 minutes.

Now you must actually build:

- Vehicle registration.
- Spot allocation.
- Ticket creation.
- Exit processing.
- Pricing.
- Tests or a runnable demonstration.

The quality of your implementation matters.

## 2.2 The biggest mistake candidates make

They start writing code immediately.

For example:

```js
class ParkingLot {
    // Start coding everything here.
}
```

Then after 20 minutes they realize:

- Their classes are incorrectly coupled.
- They need to add multiple floors.
- Pricing is difficult to change.
- A spot can be allocated twice.
- The code is too large to complete.

You should spend some time thinking before implementing.

But don't spend 40 minutes designing the perfect architecture either.

Machine coding needs balance.

## 2.3 The recommended machine-coding workflow

Assume you have 90 minutes.

| Time | What you should do |
|---|---|
| 0–10 min | Understand the problem: clarify features, constraints and expected output. |
| 10–20 min | Create the design: identify classes, APIs, relationships and important workflows. |
| 20–55 min | Implement the core functionality: build the working happy path first. |
| 55–70 min | Handle edge cases: validate inputs, prevent invalid transitions and handle failures. |
| 70–82 min | Test the application: run test cases and fix issues. |
| 82–90 min | Explain and improve: discuss trade-offs, patterns and possible extensions. |

Adjust this according to the actual interview duration and complexity.

### Step 1: Break the problem into modules

For Parking Lot:

```text
ParkingLot
 ├── ParkingFloor
 ├── ParkingSpot
 ├── Vehicle
 ├── ParkingTicket
 ├── SpotAllocator
 ├── PricingService
 ├── PaymentService
 └── ParkingService
```

This is your initial design.

Don't overcomplicate it.

### Step 2: Decide the core functionality

Implement the most important user journey first.

For example:

```text
Create Parking Lot
       |
       v
Add Floors and Spots
       |
       v
Vehicle Enters
       |
       v
Allocate Spot
       |
       v
Generate Ticket
       |
       v
Calculate Fee
       |
       v
Process Payment
       |
       v
Release Spot
```

This is called implementing a vertical slice.

A vertical slice means making one complete functionality work from beginning to end, rather than implementing ten disconnected classes.

### Step 3: Choose the simplest appropriate storage

For a basic machine-coding problem, in-memory data structures may be sufficient.

```js
class ParkingRepository {
    constructor() {
        this.floors = new Map();
        this.spots = new Map();
        this.tickets = new Map();
    }
}
```

Why `Map`?

- Efficient lookup by ID.
- Clear key-value representation.
- Avoid repeatedly searching arrays for known identifiers.

You don't need to connect MongoDB or PostgreSQL unless the requirements demand persistence.

### Step 4: Implement business logic

Keep your operations separate.

```js
class ParkingService {
    constructor(
        spotAllocator,
        ticketRepository,
        pricingStrategy,
        paymentService
    ) {
        this.spotAllocator = spotAllocator;
        this.ticketRepository = ticketRepository;
        this.pricingStrategy = pricingStrategy;
        this.paymentService = paymentService;
    }

    // Coordinate parking use cases.
}
```

The purpose of this service is to orchestrate the workflow, not implement every business rule itself.

### Step 5: Validate your own implementation

You should manually run scenarios such as:

| Test case | Expected result |
|---|---|
| Car enters when a spot is available | Ticket generated |
| Car enters when no compatible spot exists | Rejected |
| Same car enters twice | Second entry rejected |
| Vehicle exits with a valid ticket | Fee calculated |
| Vehicle exits with invalid ticket | Rejected |
| Vehicle exits twice | Second exit rejected |
| Payment fails | Spot remains occupied |

### Step 6: Make sure the solution actually runs

A surprisingly common mistake is having a beautiful architecture that doesn't execute.

Check:

- Can you instantiate the objects?
- Do methods receive the correct arguments?
- Are the dependencies injected correctly?
- Does the entry flow work?
- Does the exit flow work?
- Are invalid states rejected?
- Have you tested the code?

**My advice:** In machine coding, a smaller working system is better than a sophisticated incomplete system.

## 2.4 How to organize files in a real project

For a larger machine-coding problem, a modular structure helps.

```text
parking-lot/
│
├── entities/
│   ├── Vehicle.js
│   ├── ParkingSpot.js
│   ├── ParkingFloor.js
│   └── ParkingTicket.js
│
├── strategies/
│   ├── SpotAllocationStrategy.js
│   └── PricingStrategy.js
│
├── services/
│   ├── EntryService.js
│   ├── ExitService.js
│   └── PaymentService.js
│
├── repositories/
│   ├── TicketRepository.js
│   └── SpotRepository.js
│
├── factories/
│   └── PaymentGatewayFactory.js
│
├── enums/
│   ├── VehicleType.js
│   └── SpotStatus.js
│
├── tests/
│   ├── ParkingService.test.js
│   └── PricingStrategy.test.js
│
└── index.js
```

Don't automatically create 20 files for a 30-minute exercise. Let complexity determine the structure.

---

# 3. How to identify entities and model relationships

This is probably one of the most important topics in your screenshot.

A lot of developers can write classes, but struggle to identify what deserves to be a class and how those classes should be connected.

Let's understand this from the beginning.

## 3.1 What is an entity?

An entity is an object representing a distinct concept in the business domain that has an identity.

For example:

A vehicle has:

- Registration number.
- Vehicle type.
- Color.

But its identity is not simply its color or type.

A specific vehicle remains the same vehicle even if some of its properties change.

Likewise, a parking spot has a distinct identity.

```js
class ParkingSpot {
    constructor(id, floorId, type) {
        this.id = id;
        this.floorId = floorId;
        this.type = type;
    }
}
```

`id` identifies a particular spot.

Two spots might have the same type and floor, but they are still different spots.

### Entity vs Value Object

This is an important distinction.

| Entity | Value Object |
|---|---|
| Has a distinct identity | Defined by its values |
| Can change over time while keeping identity | Usually immutable |
| Two instances may be different despite identical attributes | Equal values usually mean equivalent objects |
| Example: ParkingSpot | Example: Money |

Consider:

```js
class Money {
    constructor(amountPaise, currency) {
        this.amountPaise = amountPaise;
        this.currency = currency;
    }

    equals(other) {
        return (
            other instanceof Money &&
            this.amountPaise === other.amountPaise &&
            this.currency === other.currency
        );
    }
}
```

Two `Money(5000, "INR")` objects represent equivalent values.

But two different parking spots with IDs `C101` and `C102` are distinct even if they have identical attributes.

Another value object:

```js
class VehicleRegistration {
    constructor(value) {
        if (!value) {
            throw new Error("Registration required");
        }

        this.value = value.toUpperCase();
        Object.freeze(this);
    }
}
```

Value objects help prevent primitive values from being used inconsistently throughout the system.

## 3.2 How to identify entities from a problem statement

Use this technique.

Consider:

> A customer places an order containing products. The customer can make payments through UPI or a card. The order has multiple items and each item has a quantity and price.

Extract nouns:

```text
Customer
Order
Product
Payment
UPI
Card
OrderItem
Quantity
Price
```

But here's a trap:

**Every noun does not automatically need to become a class.**

For example:

- Customer: likely entity.
- Order: likely entity.
- Product: likely entity.
- OrderItem: likely an entity or a value object depending on domain requirements.
- Quantity: probably a primitive or small value object.
- Price: probably a Money value object.
- UPI and Card: payment method implementations or payment method types, depending on the required behavior.

You must ask:

1. Does this concept have a distinct identity?
2. Does it own data?
3. Does it have meaningful behavior?
4. Does it have an independent lifecycle?
5. Does it participate in important business rules?

These questions help determine whether something should be an entity, value object, service, enum or another type.

## 3.3 Nouns and verbs technique

This is a useful first-pass technique.

- Nouns often reveal domain objects.
- Verbs often reveal operations or responsibilities.

Example:

> Admin adds a parking floor containing multiple spots. A vehicle enters through an entry gate. The system allocates a spot and generates a ticket.

Extract:

| Noun | Possible model |
|---|---|
| Admin | Actor / User |
| Parking floor | Entity |
| Parking spot | Entity |
| Vehicle | Entity |
| Entry gate | Entity or device |
| Ticket | Entity |

Extract verbs:

| Verb | Possible operation |
|---|---|
| Add floor | `addFloor()` |
| Add spot | `addSpot()` |
| Enter vehicle | `enterVehicle()` |
| Allocate spot | `allocate()` |
| Generate ticket | `createTicket()` |

But remember: these are clues, not automatic class-generation rules.

A use case may become a service method rather than a method on one of the nouns.

## 3.4 Different kinds of relationships

Now let's understand the relationships that connect objects.

This is extremely important for UML class diagrams and LLD discussions.

There are four particularly important concepts:

1. Association.
2. Aggregation.
3. Composition.
4. Inheritance.

There is also dependency, which we'll discuss separately.

### A. Association

Association means one class is connected to or knows about another class.

Example:

A `ParkingTicket` refers to a `Vehicle`.

```text
ParkingTicket -------- Vehicle
```

Possible code:

```js
class ParkingTicket {
    constructor(id, vehicle) {
        this.id = id;
        this.vehicle = vehicle;
    }
}
```

Association doesn't necessarily mean ownership.

The ticket references the vehicle, but it does not own the vehicle's existence.

Other examples:

- Doctor and Patient.
- Teacher and Student.
- Order and Customer.

### B. Aggregation

Aggregation represents a whole-part relationship where parts can exist independently of the whole.

Example:

A parking lot contains floors, but a floor can conceptually exist independently and could be moved or associated with another facility.

```text
ParkingLot ◇-------- ParkingFloor
```

The hollow diamond indicates aggregation in UML.

One-to-many relationship:

```text
ParkingLot 1 -------- * ParkingFloor
```

Code:

```js
class ParkingLot {
    constructor(id, floors) {
        this.id = id;
        this.floors = floors;
    }

    addFloor(floor) {
        this.floors.push(floor);
    }
}
```

Important: In JavaScript, aggregation is not enforced by language syntax. It is a design/lifecycle concept.

Also, a design discussion should explain whether floors are actually independently managed, rather than labeling every collection an aggregation.

### C. Composition

Composition is a stronger form of whole-part ownership.

The part's lifecycle is controlled by the whole.

Example:

An `Order` owns its `OrderItem` records.

```text
Order ◆-------- OrderItem
```

The filled diamond indicates composition.

```js
class Order {
    constructor(id) {
        this.id = id;
        this.items = [];
    }

    addItem(productId, quantity, unitPrice) {
        this.items.push({
            productId,
            quantity,
            unitPrice
        });
    }
}
```

When the order is deleted under this ownership model, its order items are also deleted.

A conceptual database representation could use cascading deletion.

**Very important:** Composition does not mean one JavaScript object must always create another object itself. It means the domain ownership and lifecycle are tightly connected.

### D. Inheritance

Inheritance expresses an IS-A relationship.

Example:

```text
       Vehicle
          |
    -------------
    |     |     |
   Car   Bike  Truck
```

```js
class Vehicle {
    constructor(licensePlate) {
        this.licensePlate = licensePlate;
    }
}

class Car extends Vehicle {
    constructor(licensePlate) {
        super(licensePlate);
        this.type = "CAR";
    }
}

class Motorcycle extends Vehicle {
    constructor(licensePlate) {
        super(licensePlate);
        this.type = "MOTORCYCLE";
    }
}
```

Ask:

Is a car a vehicle?

Yes.

Therefore, inheritance may be valid.

But inheritance should be used only when the subtype genuinely satisfies the parent's contract and adds meaningful specialized behavior or data.

For basic Parking Lot requirements, one `Vehicle` class with a `vehicleType` can be simpler.

### E. Dependency

Dependency means one class temporarily uses another class to perform some operation.

For example:

```js
class PricingService {
    constructor(pricingStrategy) {
        this.pricingStrategy = pricingStrategy;
    }

    calculate(ticket, exitTime) {
        return this.pricingStrategy.calculate(
            ticket,
            exitTime
        );
    }
}
```

`PricingService` depends on the pricing strategy.

In UML, dependency is usually represented by a dashed arrow.

This is a critical relationship because it tells us where coupling exists.

## 3.5 Association vs Aggregation vs Composition

People often get confused between these three.

Let's compare them:

| Feature | Association | Aggregation | Composition |
|---|---|---|---|
| Meaning | General connection | Weak whole-part relationship | Strong whole-part ownership |
| Ownership | Not implied | Weak/shared or independent | Strong |
| Part can exist independently | Yes | Yes | Usually no, within the ownership model |
| Lifecycle dependency | Not implied | Not implied | Strong |
| UML symbol | Simple line | Hollow diamond | Filled diamond |
| Example | Ticket–Vehicle | Lot–Floor | Order–OrderItem |

Think about the difference:

- A doctor knows a patient: association.
- A team groups players who can exist independently: aggregation.
- An order owns its line items: composition.

These are conceptual modeling relationships, not merely different ways of storing arrays.

## 3.6 Cardinality and multiplicity

Another important topic.

Cardinality tells us how many objects can participate in a relationship.

Consider:

```text
ParkingLot 1 -------- * ParkingFloor
```

It means one parking lot can have multiple floors.

Common multiplicities:

| Notation | Meaning |
|---|---|
| `1` | Exactly one |
| `0..1` | Zero or one |
| `*` | Zero or more |
| `1..*` | One or more |
| `2..5` | Between two and five |

Parking system examples:

```text
ParkingLot    1 -------- * ParkingFloor
ParkingFloor  1 -------- * ParkingSpot
Vehicle       1 -------- * ParkingTicket (over time)
ParkingSpot   1 -------- * ParkingTicket (over time)
ParkingTicket 1 -------- * PaymentAttempt
```

The last two are historical relationships: one physical spot can be associated with many tickets over time, but ordinarily has only one active occupant at once.

This is why understanding cardinality and time matters.

A spot cannot have multiple active parking tickets simultaneously, even though it has many historical tickets.

## 3.7 How to create a class diagram

Let's bring everything together.

A class diagram should communicate:

- Classes.
- Attributes.
- Operations.
- Relationships.
- Multiplicity.
- Inheritance.
- Dependencies.

For example:

```mermaid
classDiagram
    class ParkingLot {
      -id
      -name
      +addFloor()
      +getFloors()
    }

    class ParkingFloor {
      -id
      -floorNumber
      -spots
      +getAvailableSpots()
    }

    class ParkingSpot {
      -id
      -status
      -spotType
      +occupy()
      +release()
    }

    class Vehicle {
      -licensePlate
      -vehicleType
    }

    class ParkingTicket {
      -id
      -entryTime
      -exitTime
      -status
      +close()
    }

    class EntryService {
      +enterVehicle()
    }

    class ExitService {
      +exitVehicle()
    }

    class SpotAllocator {
      +allocate()
    }

    class PricingStrategy {
      +calculate()
    }

    ParkingLot "1" o-- "*" ParkingFloor
    ParkingFloor "1" *-- "*" ParkingSpot
    ParkingTicket "*" --> "1" Vehicle
    ParkingTicket "*" --> "1" ParkingSpot
    EntryService --> SpotAllocator
    EntryService --> ParkingTicket
    ExitService --> PricingStrategy
```

The diagram is a communication tool. It should reflect meaningful domain ownership and collaboration, not just every possible class and arrow.

---

# 4. How to write Clean Code

This topic is very important because a well-designed system can still become difficult to maintain if its implementation is poor.

Let's understand one thing first.

**Clean Code does not mean writing fewer lines of code.**

It means writing code that another developer can understand, modify, test and debug without unnecessarily understanding the entire application.

## 4.1 Understand the characteristics of clean code

Good code should have:

1. Meaningful names.
2. Small and focused functions.
3. High cohesion.
4. Low coupling.
5. Encapsulation.
6. Clear abstractions.
7. Predictable error handling.
8. Minimal duplication.
9. Testability.
10. Consistent conventions.

Let's understand them through JavaScript.

## 4.2 Meaningful naming

Names should explain the intention of the code.

Bad:

```js
function calc(t, x) {
    return t * x;
}
```

What does `t` mean?

What does `x` mean?

What does the function calculate?

Better:

```js
function calculateParkingFee(hourlyRate, parkingHours) {
    return hourlyRate * parkingHours;
}
```

Now the intention is clear.

Another example:

Bad:

```js
const d = new Date();
const a = spots.filter(s => s.st === 1);
```

Better:

```js
const currentTime = new Date();

const availableSpots = spots.filter(
    spot => spot.status === SpotStatus.AVAILABLE
);
```

### Naming guidelines

| Element | Naming convention | Example |
|---|---|---|
| Class | PascalCase | `ParkingTicket` |
| Function | camelCase | `calculateFee()` |
| Variable | camelCase | `parkingDuration` |
| Constant | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Enum | Usually PascalCase object | `TicketStatus` |
| Boolean | Meaningful predicate | `isAvailable` |

One special tip:

Boolean variable names should answer a question.

```js
isAvailable
hasActiveTicket
canPark
isPaymentCompleted
```

Compare:

```js
const status = true;
```

with:

```js
const isPaymentSuccessful = true;
```

The second is more expressive.

## 4.3 Single Responsibility Principle at function level

We discussed SRP at class level.

But it also matters at function level.

Consider:

```js
async function exitVehicle(ticketId) {
    const ticket = await database.findTicket(ticketId);

    const duration = calculateDuration(ticket.entryTime);

    const amount = calculateFee(duration);

    const payment = await paymentGateway.charge(amount);

    if (payment.success) {
        await database.updateTicket(ticketId);
        await database.releaseSpot(ticket.spotId);
        await sendEmail(ticket.vehicle.email);
    }
}
```

This function handles:

- Ticket retrieval.
- Duration calculation.
- Pricing.
- Payment.
- Database updates.
- Spot release.
- Email notifications.

It is handling too many things.

We should separate the operations.

```js
class ExitService {
    constructor(
        ticketRepository,
        pricingService,
        paymentService,
        parkingSpotService
    ) {
        this.ticketRepository = ticketRepository;
        this.pricingService = pricingService;
        this.paymentService = paymentService;
        this.parkingSpotService = parkingSpotService;
    }

    async exitVehicle(ticketId) {
        const ticket =
            await this.ticketRepository.findById(ticketId);

        this.validateTicket(ticket);

        const amount =
            this.pricingService.calculate(ticket);

        const payment =
            await this.paymentService.process(
                ticket,
                amount
            );

        if (!payment.success) {
            throw new Error("Payment failed");
        }

        await this.completeExit(ticket, payment);

        return payment;
    }

    validateTicket(ticket) {
        if (!ticket) {
            throw new Error("Ticket not found");
        }

        if (ticket.status !== "ACTIVE") {
            throw new Error("Ticket is not active");
        }
    }

    async completeExit(ticket, payment) {
        // Coordinate successful exit.
    }
}
```

This is better organization, but notice something subtle:

`ExitService` still coordinates the whole exit workflow.

That is acceptable.

SRP doesn't mean every method must have exactly one line or every operation must become a class.

A service can have the responsibility of coordinating a particular use case.

## 4.4 High Cohesion

Cohesion means how closely related the responsibilities inside a module or class are.

A highly cohesive class has responsibilities that belong together.

Example:

```js
class ParkingTicket {
    activate() {}
    close() {}
    cancel() {}
    getDuration() {}
    isActive() {}
}
```

These methods all relate to the parking ticket's lifecycle.

That is good cohesion.

But consider:

```js
class ParkingTicket {
    activate() {}
    close() {}
    sendEmail() {}
    calculateTax() {}
    connectToMongoDB() {}
    openGate() {}
}
```

These responsibilities are unrelated.

The class has low cohesion.

### High cohesion

```text
PaymentService
- Process payment
- Check payment status
- Handle payment retry
- Coordinate refund
```

### Low cohesion

```text
PaymentService
- Process payment
- Allocate parking spots
- Generate tickets
- Update display board
```

## 4.5 Low Coupling

Coupling describes how dependent one module is on another.

Consider:

```js
class ExitService {
    constructor() {
        this.gateway = new UpiPaymentGateway();
        this.database = new MongoDBTicketRepository();
        this.pricing = new HourlyPricingStrategy();
    }
}
```

This class knows about specific implementations.

Changing the database or payment gateway requires changing `ExitService`.

A better design:

```js
class ExitService {
    constructor({
        paymentService,
        ticketRepository,
        pricingStrategy
    }) {
        this.paymentService = paymentService;
        this.ticketRepository = ticketRepository;
        this.pricingStrategy = pricingStrategy;
    }
}
```

Now these dependencies are supplied from outside.

Example configuration:

```js
const exitService = new ExitService({
    paymentService: new PaymentService(
        new UpiPaymentGateway()
    ),

    ticketRepository:
        new MongoTicketRepository(),

    pricingStrategy:
        new HourlyPricingStrategy()
});
```

This is dependency injection.

The benefit is that you can replace dependencies without changing the high-level business workflow.

For example, testing becomes easy:

```js
const mockPaymentService = {
    process: async () => ({
        success: true,
        transactionId: "TEST_123"
    })
};
```

You can test your exit workflow without making an actual UPI payment.

## 4.6 Encapsulation: protect object state

This is one of the most fundamental OOP concepts.

Suppose we have:

```js
class ParkingSpot {
    constructor() {
        this.status = "AVAILABLE";
    }
}
```

Anyone can do:

```js
spot.status = "OCCUPIED";

spot.status = "AVAILABLE";

spot.status = "UNKNOWN";
```

Our object cannot enforce its own rules.

This is dangerous.

Instead, expose valid operations.

```js
class ParkingSpot {
    #status = "AVAILABLE";
    #ticketId = null;

    getStatus() {
        return this.#status;
    }

    occupy(ticketId) {
        if (this.#status !== "AVAILABLE") {
            throw new Error(
                "Spot cannot be occupied"
            );
        }

        this.#status = "OCCUPIED";
        this.#ticketId = ticketId;
    }

    release(ticketId) {
        if (this.#status !== "OCCUPIED") {
            throw new Error(
                "Spot is not occupied"
            );
        }

        if (this.#ticketId !== ticketId) {
            throw new Error(
                "Ticket ownership mismatch"
            );
        }

        this.#status = "AVAILABLE";
        this.#ticketId = null;
    }
}
```

Now external code cannot directly modify the private state.

The object controls its own valid state transitions.

This is encapsulation.

### Encapsulation vs Abstraction

These two are related but different.

**Encapsulation:** Hiding and protecting internal state and implementation.

**Abstraction:** Exposing the essential behavior while hiding unnecessary implementation details.

Example:

```js
class SpotAllocator {
    constructor(strategy) {
        this.strategy = strategy;
    }

    allocate(floors, vehicle, ticketId) {
        return this.strategy.allocate(
            floors,
            vehicle,
            ticketId
        );
    }
}
```

The caller only needs to know about `allocate()`.

It doesn't need to know the exact algorithm being used.

That is abstraction.

## 4.7 Avoid Magic Numbers and Strings

Bad:

```js
function calculateFee(hours) {
    return hours * 50;
}
```

What is 50?

Is it a motorcycle rate or a car rate?

Better:

```js
const PARKING_RATES = Object.freeze({
    MOTORCYCLE: 20,
    CAR: 50,
    TRUCK: 100
});

function calculateFee(hours, vehicleType) {
    const hourlyRate = PARKING_RATES[vehicleType];

    if (hourlyRate === undefined) {
        throw new Error("Unknown vehicle type");
    }

    return hours * hourlyRate;
}
```

For currency calculations in real systems, represent money in the smallest currency unit, such as paise, rather than relying on floating-point rupee calculations.

Avoid magic statuses:

```js
if (ticket.status === 1) {}
```

Prefer:

```js
if (ticket.status === TicketStatus.ACTIVE) {}
```

This makes code easier to understand.

## 4.8 Avoid unnecessary duplication – DRY

DRY stands for **Don't Repeat Yourself**.

Suppose you have:

```js
class CarPricing {
    calculate(hours) {
        return Math.ceil(hours) * 50;
    }
}

class BikePricing {
    calculate(hours) {
        return Math.ceil(hours) * 20;
    }
}
```

Both classes duplicate the duration-rounding logic.

Better:

```js
function calculateBillableHours(durationMs) {
    const HOUR_IN_MS = 60 * 60 * 1000;

    return Math.max(
        1,
        Math.ceil(durationMs / HOUR_IN_MS)
    );
}
```

Then:

```js
class CarPricing {
    calculate(durationMs) {
        return (
            calculateBillableHours(durationMs) * 50
        );
    }
}

class BikePricing {
    calculate(durationMs) {
        return (
            calculateBillableHours(durationMs) * 20
        );
    }
}
```

However, don't overapply DRY.

Two pieces of code that look similar today may represent different business rules and may evolve independently.

The objective is not to eliminate every repeated line. It's to avoid duplicated knowledge and duplicated business rules.

## 4.9 Avoid overengineering and unnecessary abstraction

Suppose your system only supports one pricing rule.

You immediately introduce:

- Pricing engine.
- Pricing manager.
- Pricing factory.
- Pricing registry.
- Pricing provider.
- Pricing resolver.
- Pricing adapter.

This is unnecessary.

A simple class may be enough.

```js
class HourlyPricingStrategy {
    calculate(ticket, exitTime) {
        // Calculate hourly fee.
    }
}
```

Add more abstractions when requirements justify them.

This is where the principle KISS becomes useful:

**Keep It Simple, Stupid.**

Another related principle is YAGNI:

**You Aren't Gonna Need It.**

Don't build imaginary future functionality at the expense of the actual requirements.

## 4.10 Error handling is part of clean code

Consider:

```js
async function getTicket(id) {
    try {
        return await database.find(id);
    } catch (error) {
        console.log(error);
    }
}
```

Problem?

If the database fails, the method returns `undefined`.

The caller cannot distinguish:

- Ticket doesn't exist.
- Database connection failed.
- Database timed out.

Better:

```js
async function getTicket(id) {
    try {
        return await database.findById(id);
    } catch (error) {
        logger.error("Failed to fetch ticket", {
            ticketId: id,
            error
        });

        throw new Error(
            "Unable to retrieve parking ticket",
            { cause: error }
        );
    }
}
```

You can also use typed custom errors:

```js
class TicketNotFoundError extends Error {
    constructor(ticketId) {
        super(`Ticket ${ticketId} not found`);
        this.name = "TicketNotFoundError";
    }
}

class ParkingFullError extends Error {
    constructor() {
        super("No parking spot available");
        this.name = "ParkingFullError";
    }
}
```

Then your API layer can map these to appropriate HTTP responses.

For example:

- `TicketNotFoundError` → 404.
- `ParkingFullError` → 409 or a suitable business response.
- Unexpected infrastructure failure → 500 or retryable error.

Don't hide errors and don't catch exceptions merely to log them.

## 4.11 Testability is part of clean code

Good code should be testable without requiring every external system.

Example:

```js
class ParkingService {
    constructor(allocator, ticketRepository, clock) {
        this.allocator = allocator;
        this.ticketRepository = ticketRepository;
        this.clock = clock;
    }
}
```

Why inject a clock?

Because time-dependent logic can be difficult to test.

Instead of:

```js
const exitTime = new Date();
```

you can use:

```js
const exitTime = this.clock.now();
```

In tests:

```js
const fakeClock = {
    now: () => new Date(
        "2026-12-05T10:00:00Z"
    )
};
```

Now your test is deterministic.

The general principle is:

**Dependencies that are unpredictable or external should often be controllable from outside.**

Examples:

- Current time.
- Random ID generation.
- Database.
- HTTP APIs.
- Payment gateway.
- File system.

---

# 5. How to choose Design Patterns

Now comes a very important topic.

Many developers learn 23 GoF patterns and then try to use every pattern in every LLD problem.

That is not the correct approach.

You should understand:

**Design patterns are not features to add. They are reusable solutions to recurring design problems.**

## 5.1 First understand why patterns exist

Imagine you have this code:

```js
class ParkingService {
    parkVehicle(vehicle) {
        let spot = null;

        if (vehicle.type === "CAR") {
            spot = this.findCompactSpot();
        } else if (vehicle.type === "BIKE") {
            spot = this.findBikeSpot();
        } else if (vehicle.type === "TRUCK") {
            spot = this.findLargeSpot();
        }

        return spot;
    }
}
```

This code works.

But tomorrow you introduce:

- Electric vehicle.
- VIP vehicle.
- Disabled parking.
- Nearest-spot allocation.
- Cheapest-spot allocation.

Your class becomes full of conditional statements.

The problem is not `if/else` itself.

The problem is that multiple independent business policies are mixed together.

We need a mechanism to isolate changing behavior.

This is why patterns exist.

## 5.2 How to identify which pattern is needed

Use this decision guide.

| Problem you notice | Pattern to consider | Why |
|---|---|---|
| Changing algorithms or business rules | Strategy | Swap how something is performed |
| Complex or varying object creation | Factory | Centralize object construction |
| Different external APIs | Adapter | Make incompatible providers conform to an expected interface |
| Multiple subscribers need updates | Observer | Notify interested components |
| Behavior depends heavily on current state | State | Encapsulate state-specific behavior |
| Persistence details leak into business logic | Repository | Separate business logic from storage |
| Add behavior without changing the original object | Decorator | Wrap an object with optional capabilities |
| Represent an action as an object | Command | Support queued actions, retries, undo or auditability |

Let's understand each one properly.

## 5.3 Strategy Pattern

**Very important for LLD interviews.**

### Problem

Suppose different parking allocation algorithms exist:

- First available.
- Nearest to gate.
- Cheapest.
- Nearest to elevator.

You want the allocation algorithm to be interchangeable.

### Bad design

```js
class ParkingService {
    constructor() {
        this.strategy = "NEAREST";
    }

    allocate(vehicle, floors) {
        if (this.strategy === "FIRST_AVAILABLE") {
            // Logic A
        } else if (this.strategy === "NEAREST") {
            // Logic B
        } else if (this.strategy === "CHEAPEST") {
            // Logic C
        }
    }
}
```

### Better design

Create a common contract:

```js
class SpotAllocationStrategy {
    allocate(floors, vehicle) {
        throw new Error("Not implemented");
    }
}
```

Implement separate algorithms:

```js
class FirstAvailableStrategy
    extends SpotAllocationStrategy {

    allocate(floors, vehicle) {
        // Find first compatible available spot.
    }
}
```

```js
class NearestSpotStrategy
    extends SpotAllocationStrategy {

    allocate(floors, vehicle) {
        // Find nearest compatible available spot.
    }
}
```

Use a context class:

```js
class SpotAllocator {
    constructor(strategy) {
        this.strategy = strategy;
    }

    setStrategy(strategy) {
        this.strategy = strategy;
    }

    allocate(floors, vehicle) {
        return this.strategy.allocate(
            floors,
            vehicle
        );
    }
}
```

Usage:

```js
const allocator = new SpotAllocator(
    new NearestSpotStrategy()
);

allocator.allocate(floors, vehicle);
```

Later:

```js
allocator.setStrategy(
    new FirstAvailableStrategy()
);
```

### What is happening internally?

The context object delegates work to a strategy object.

The context doesn't need to know how the algorithm works.

```text
SpotAllocator (Context)
        |
        v
   Allocation strategy
      /          \
     v            v
FirstAvailable  NearestSpot
 Algorithm A    Algorithm B
```

### When should you use it?

Use Strategy when:

- You have multiple algorithms for the same operation.
- These algorithms should be interchangeable.
- You expect new algorithms to be added.
- The conditional logic is becoming difficult to maintain.

Don't use it for every two-line conditional.

## 5.4 Factory Pattern

### Problem

You have multiple payment gateway implementations.

```js
new UpiPaymentGateway();
new CardPaymentGateway();
new CashPaymentGateway();
```

Somewhere in your application, you need to decide which implementation to create.

This is an object-creation problem.

Factory Pattern centralizes that decision.

```js
class PaymentGatewayFactory {
    static create(method) {
        const gateways = {
            UPI: () => new UpiPaymentGateway(),
            CARD: () => new CardPaymentGateway(),
            CASH: () => new CashPaymentGateway()
        };

        const createGateway = gateways[method];

        if (!createGateway) {
            throw new Error(
                "Unsupported payment method"
            );
        }

        return createGateway();
    }
}
```

Usage:

```js
const gateway =
    PaymentGatewayFactory.create("UPI");
```

### Strategy vs Factory: Extremely important

These two patterns are frequently confused.

| Factory | Strategy |
|---|---|
| Solves object-creation problems | Solves interchangeable-behavior problems |
| Decides which object to create | Decides which behavior to use |
| Usually returns an instance | Usually executes or delegates to behavior |
| Example: Create UPI gateway | Example: Charge using UPI gateway |

They can be used together.

Example:

```js
const gateway =
    PaymentGatewayFactory.create("UPI");

const paymentService =
    new PaymentService(gateway);
```

Factory creates the strategy implementation; the payment service uses it.

## 5.5 Adapter Pattern

This is particularly useful for backend developers because we frequently integrate external services.

Suppose your application uses:

```js
paymentGateway.charge(amount);
```

But different providers expose different APIs.

Provider A:

```js
providerA.makePayment({
    amount,
    currency: "INR"
});
```

Provider B:

```js
providerB.payNow({
    totalAmount: amount,
    currencyCode: "INR"
});
```

Our application should not need to understand both provider-specific APIs.

Create adapters.

```js
class ProviderAAdapter {
    constructor(providerA) {
        this.providerA = providerA;
    }

    async charge(amount) {
        return this.providerA.makePayment({
            amount,
            currency: "INR"
        });
    }
}
```

```js
class ProviderBAdapter {
    constructor(providerB) {
        this.providerB = providerB;
    }

    async charge(amount) {
        return this.providerB.payNow({
            totalAmount: amount,
            currencyCode: "INR"
        });
    }
}
```

Now the business logic always communicates using:

```js
paymentGateway.charge(amount);
```

The adapter translates the application's expected contract into the provider's interface.

### Strategy vs Adapter

Another common interview question.

- Strategy provides interchangeable implementations of a behavior.
- Adapter makes an incompatible implementation usable through an expected interface.

They may look similar in code, but their intentions differ.

## 5.6 Observer Pattern

Problem:

Whenever a parking spot becomes occupied or available, these components need updates:

- Floor display board.
- Main parking display.
- Mobile application.
- Admin dashboard.

Without Observer:

```js
class ParkingSpot {
    occupy() {
        // Change status.

        floorDisplay.update();
        mobileApp.update();
        adminDashboard.update();
    }
}
```

This tightly couples the parking spot to all consumers.

Observer solves this.

```js
class EventEmitter {
    constructor() {
        this.listeners = new Map();
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }

        this.listeners.get(event).push(callback);
    }

    emit(event, data) {
        const callbacks =
            this.listeners.get(event) || [];

        callbacks.forEach(callback => {
            callback(data);
        });
    }
}
```

Usage:

```js
const events = new EventEmitter();

events.on(
    "SPOT_OCCUPIED",
    data => {
        console.log("Update display", data);
    }
);

events.on(
    "SPOT_OCCUPIED",
    data => {
        console.log("Update admin dashboard", data);
    }
);
```

Now the producer publishes an event without knowing who is listening.

In production, the publisher can be integrated with a message broker.

Important distinction:

An in-memory Observer implementation does not guarantee durable message delivery. If updates must survive crashes, use reliable event publication mechanisms such as a transactional outbox and a durable message broker.

## 5.7 State Pattern

This pattern is used when an object's behavior depends on its current state.

Consider a ParkingTicket.

Possible states:

```text
CREATED
   |
   v
ACTIVE
   |
   v
PAYMENT_PENDING
   |
   +--------> PAYMENT_FAILED
   |                |
   |                +----> PAYMENT_PENDING
   |
   v
PAYMENT_COMPLETED
   |
   v
CLOSED
```

We could implement this using conditionals:

```js
class ParkingTicket {
    pay() {
        if (this.status === "ACTIVE") {
            // ...
        } else if (this.status === "PAYMENT_PENDING") {
            // ...
        } else if (this.status === "CLOSED") {
            // ...
        }
    }
}
```

With many states and many state-dependent operations, this becomes difficult.

State Pattern lets us encapsulate state-specific behavior.

Conceptually:

```js
class ActiveTicketState {
    pay(ticket) {
        ticket.setState(
            new PaymentPendingState()
        );
    }
}

class PaymentPendingState {
    complete(ticket) {
        ticket.setState(
            new ClosedTicketState()
        );
    }
}

class ClosedTicketState {
    pay() {
        throw new Error(
            "Closed ticket cannot be paid again"
        );
    }
}
```

The ticket delegates operations to its current state object.

### When should you use it?

Use State Pattern when:

- Many states exist.
- Different operations are allowed in different states.
- Conditional transitions are growing.
- State-specific behavior is significant.

For a basic ACTIVE/CLOSED ticket, an enum with validation is probably enough.

## 5.8 Repository Pattern

This is particularly useful in backend development.

Consider:

```js
class ParkingService {
    async getTicket(id) {
        return await mongoose
            .model("Ticket")
            .findById(id);
    }
}
```

Now your business service directly knows about MongoDB.

Suppose the project migrates to PostgreSQL.

You must modify the service.

Instead, create a repository.

```js
class TicketRepository {
    async findById(id) {
        throw new Error("Not implemented");
    }

    async save(ticket) {
        throw new Error("Not implemented");
    }
}
```

MongoDB implementation:

```js
class MongoTicketRepository
    extends TicketRepository {

    async findById(id) {
        return TicketModel.findById(id);
    }

    async save(ticket) {
        return TicketModel.findByIdAndUpdate(
            ticket.id,
            ticket,
            { new: true }
        );
    }
}
```

Business service:

```js
class ParkingService {
    constructor(ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    async getTicket(id) {
        return this.ticketRepository.findById(id);
    }
}
```

The business service does not care about the storage technology.

This also makes unit testing easier because you can provide a fake repository.

Important: A repository should normally represent a meaningful collection or aggregate-oriented persistence abstraction, not blindly wrap every database operation in a separate method.

## 5.9 Decorator Pattern

Imagine a payment operation.

You need:

- Logging.
- Retry.
- Metrics.
- Validation.

You don't want to modify the core gateway for every additional behavior.

A decorator wraps another implementation.

```js
class LoggingPaymentDecorator {
    constructor(paymentGateway, logger) {
        this.paymentGateway = paymentGateway;
        this.logger = logger;
    }

    async charge(amount) {
        this.logger.info("Payment started", {
            amount
        });

        const result =
            await this.paymentGateway.charge(amount);

        this.logger.info("Payment completed", {
            success: result.success
        });

        return result;
    }
}
```

Usage:

```js
const gateway = new LoggingPaymentDecorator(
    new UpiPaymentGateway(),
    logger
);
```

The original gateway remains unchanged.

Decorators are especially useful when multiple optional behaviors need to be composed.

## 5.10 Command Pattern

Imagine a parking administrator can execute commands:

- Add a floor.
- Add a parking spot.
- Disable a parking spot.
- Change pricing.
- Generate a report.

You can represent an action as an object.

```js
class DisableParkingSpotCommand {
    constructor(spotRepository, spotId) {
        this.spotRepository = spotRepository;
        this.spotId = spotId;
    }

    async execute() {
        return this.spotRepository.disable(
            this.spotId
        );
    }
}
```

Why is this useful?

Because command objects can be:

- Queued.
- Retried.
- Logged.
- Audited.
- Executed later.
- Potentially reversed if an undo operation is implemented.

This is useful for complex workflows and job-processing systems.

## 5.11 Design patterns comparison

| Pattern | Main question it answers |
|---|---|
| Strategy | Which algorithm should be used? |
| Factory | Which object should be created? |
| Adapter | How do I work with an incompatible API? |
| Observer | How do I notify multiple interested components? |
| State | How should behavior change with state? |
| Repository | How can business logic remain independent of storage? |
| Decorator | How can I add optional behavior around an object? |
| Command | How can I represent an operation as an object? |

### One golden rule for design patterns

Whenever you are thinking of using a pattern, answer these three questions:

1. What specific problem am I solving?
2. What becomes easier after introducing this pattern?
3. What additional complexity am I introducing?

If you cannot answer these, you probably don't need that pattern.

---

# 6. How to handle Concurrency Scenarios

**Very important for SDE-2 interviews.**

This topic separates many basic LLD answers from production-aware designs.

Let's understand it from scratch.

## 6.1 What is concurrency?

Concurrency means multiple operations are in progress during overlapping periods.

It doesn't necessarily mean they execute at the exact same instant.

Parallelism means operations are actually executing simultaneously on different execution resources.

A concurrency problem occurs when multiple operations interact with shared state and the result depends on the order in which they execute.

Let's take a simple example.

You have one parking spot:

```text
Spot C101 = AVAILABLE
```

Two vehicles arrive through different entry gates.

- Vehicle A wants C101.
- Vehicle B wants C101.

What should happen?

Exactly one vehicle should get the spot.

But without protection, both requests may believe that the spot is available.

This is a **race condition**.

## 6.2 Understand race conditions step by step

Suppose the implementation is:

```js
async function parkVehicle(vehicle) {
    const spot = await findAvailableSpot();

    if (!spot) {
        throw new Error("Parking full");
    }

    await generateTicket(vehicle);

    await markSpotOccupied(spot.id);

    return spot;
}
```

Imagine this execution:

```text
Request A                    Request B
---------                    ---------
Reads C101 as AVAILABLE
                             Reads C101 as AVAILABLE
Generates ticket for C101
                             Generates ticket for C101
Marks C101 occupied
                             Also tries to mark C101 occupied
```

The problem is that checking availability and claiming the spot are two separate operations.

Between those operations, another request can change the state.

This is a classic time-of-check to time-of-use problem.

## 6.3 What is a critical section?

A critical section is a portion of code that accesses shared mutable state and must be protected from unsafe concurrent access.

Example:

```text
Find available spot
       |
       v
Validate availability
       |
       v
Reserve spot
```

These operations must be coordinated so that two requests cannot both successfully reserve the same spot.

Merely writing them next to each other in JavaScript does not make them atomic.

## 6.4 Solution 1: Atomic operations

This is usually the first solution you should consider.

Instead of doing:

```text
1. Read the spot.
2. Check availability.
3. Update the spot.
```

Perform a conditional update.

MongoDB example:

```js
const spot = await ParkingSpotModel.findOneAndUpdate(
    {
        _id: spotId,
        status: "AVAILABLE"
    },
    {
        $set: {
            status: "OCCUPIED",
            currentTicketId: ticketId
        }
    },
    {
        new: true
    }
);

if (!spot) {
    throw new Error(
        "Spot is no longer available"
    );
}
```

What happens?

The database checks whether the spot is still available and performs the update atomically for that document.

If request A succeeds first, request B's condition no longer matches.

Therefore, B cannot claim the same spot.

**Key concept:**

**Atomicity means the protected operation happens as one indivisible unit from the perspective of competing operations.**

One important detail: this atomic update protects one spot document. It does not automatically make ticket creation, payment, and all other database operations one atomic transaction.

We still need to handle those separately.

## 6.5 Solution 2: Database transactions

Suppose we have two related operations:

1. Mark a parking spot as occupied.
2. Create a parking ticket.

Both should be consistent.

What if:

- Spot update succeeds.
- Ticket creation fails.

We now have an occupied spot with no ticket.

This is inconsistent.

A database transaction allows multiple database operations to be committed together or rolled back together.

Conceptually:

```sql
BEGIN;

SELECT *
FROM parking_spots
WHERE id = 'C101'
FOR UPDATE;

-- Validate that the spot is available.

UPDATE parking_spots
SET status = 'OCCUPIED',
    current_ticket_id = 'TICKET_101'
WHERE id = 'C101'
  AND status = 'AVAILABLE';

-- Verify exactly one row was updated.

INSERT INTO parking_tickets (
    id,
    spot_id,
    license_plate,
    status
)
VALUES (
    'TICKET_101',
    'C101',
    'UP93AB1234',
    'ACTIVE'
);

COMMIT;
```

If any operation fails:

```sql
ROLLBACK;
```

`SELECT ... FOR UPDATE` is an example of pessimistic row locking in databases that support it.

The exact query, isolation level and transaction behavior depend on your database.

### Important concept: ACID

Transactions are commonly discussed using ACID properties.

| Property | Meaning | Parking Lot example |
|---|---|---|
| Atomicity | All operations succeed or none do | Ticket and spot assignment |
| Consistency | Constraints remain valid | One active vehicle per spot |
| Isolation | Concurrent operations don't create invalid results | Two cars cannot claim one spot |
| Durability | Committed data survives failures | Ticket remains after server restart |

You should know all four for backend interviews.

## 6.6 Solution 3: Pessimistic locking

Pessimistic locking assumes that conflicts might happen and prevents other operations from changing a resource while it is locked.

Example:

```text
Transaction A:
    Lock C101
    Check availability
    Allocate C101
    Commit
    Unlock C101

Transaction B:
    Wait for C101
    Read the updated state
    Find that C101 is occupied
```

This is useful when:

- Contention is high.
- Conflicting operations are expensive.
- A strict serial allocation process is needed.

Disadvantages:

- Requests may wait.
- Locks consume database resources.
- Poor locking order can cause deadlocks.
- Transactions held for too long reduce throughput.

## 6.7 Solution 4: Optimistic locking

Optimistic locking assumes conflicts are relatively uncommon.

We store a version number with the resource.

```text
ParkingSpot:
    id = C101
    status = AVAILABLE
    version = 1
```

Request A reads version 1.

Request B also reads version 1.

Request A updates:

```text
status = OCCUPIED
version = 2
```

Request B tries to update using version 1.

Its operation fails because the current version is now 2.

SQL example:

```sql
UPDATE parking_spots
SET status = 'OCCUPIED',
    version = version + 1
WHERE id = 'C101'
  AND status = 'AVAILABLE'
  AND version = 1;
```

If the affected row count is zero, the request must retry or return a conflict response.

### Optimistic vs Pessimistic locking

| Optimistic locking | Pessimistic locking |
|---|---|
| Detects conflicts during update | Prevents conflicting updates through locks |
| Uses version or conditional updates | Uses locks |
| Usually no long lock waiting | Can create waiting |
| Good when conflicts are relatively rare | Useful with high contention |
| May require retries | Can reduce concurrent throughput |

Both are valid. The appropriate choice depends on contention, correctness requirements and database behavior.

## 6.8 Very important: JavaScript single-threading does not eliminate concurrency problems

Since you are a Node.js backend developer, understand this deeply.

JavaScript execution in a typical Node.js event loop executes JavaScript callbacks on one main thread at a time.

But asynchronous operations can interleave.

For example:

```js
let availableSeats = 1;

async function bookSeat(userId) {
    if (availableSeats > 0) {
        await someAsyncOperation();

        availableSeats--;
        console.log(`${userId} booked`);
    }
}
```

Run:

```js
bookSeat("USER_A");
bookSeat("USER_B");
```

Possible execution:

```text
USER_A checks availableSeats = 1

USER_A waits

USER_B checks availableSeats = 1

USER_B waits

USER_A decreases availableSeats to 0

USER_B decreases availableSeats to -1
```

Both users believe they booked the same seat.

Why?

Because the shared value was read before the asynchronous boundary and the read-check-update operation was not atomic.

This is why understanding the event loop alone is not enough.

Also, in actual backend deployments, you may have:

- Multiple Node.js processes.
- Cluster workers.
- Multiple containers.
- Multiple Kubernetes pods.
- Multiple application servers.
- Background job workers.

An in-memory mutex in one Node.js process cannot protect shared data across all of them.

For cross-instance correctness, use suitable database guarantees or a properly designed distributed coordination mechanism.

### When can we use an in-memory mutex?

In a single-process application, a mutex can protect shared in-memory state.

Conceptually:

```js
await mutex.runExclusive(async () => {
    const spot = findAvailableSpot();

    if (!spot) {
        throw new Error("Parking full");
    }

    spot.occupy(ticketId);
});
```

But this protection works only among operations sharing that same mutex instance.

It is not a replacement for database-level protection in a horizontally scaled application.

## 6.9 Other important concurrency scenarios

An interviewer may ask about concurrency beyond parking allocation.

Let's cover the common ones.

### Scenario A: Two people book the last movie ticket

Available seats:

```text
A1 = AVAILABLE
```

Two users try to book A1.

Use:

- Atomic conditional reservation.
- Database transaction.
- Unique constraints or equivalent invariants.
- Temporary reservation expiry if checkout takes time.

### Scenario B: Two customers buy the last product

Inventory:

```text
Product stock = 1
```

Two customers attempt to purchase it.

Unsafe:

```js
const product = await Product.findById(id);

if (product.stock > 0) {
    product.stock--;

    await product.save();
}
```

This can lead to overselling.

Safer:

```js
const result = await Product.updateOne(
    {
        _id: productId,
        stock: { $gt: 0 }
    },
    {
        $inc: {
            stock: -1
        }
    }
);

if (result.modifiedCount !== 1) {
    throw new Error("Out of stock");
}
```

The condition and decrement happen as a single atomic update to the product document.

### Scenario C: Duplicate payment

A customer clicks the Pay button three times.

Or the client sends the same request again because it didn't receive the response.

Without idempotency, the customer might be charged multiple times.

Use an idempotency key.

```js
const paymentRequest = {
    ticketId: "TICKET_101",
    amountPaise: 25000,
    idempotencyKey: "PARKING-TICKET_101"
};
```

The payment system stores or recognizes this key.

Repeated requests with the same key should return the same logical payment result rather than initiate a fresh charge.

You must also define what happens if someone tries to reuse the same key with a different amount or request payload. That should be rejected.

### Scenario D: Two users update the same profile

User A changes the name.

User B changes the phone number.

Both read version 1.

If both replace the entire document, one update can overwrite the other.

Use:

- Partial updates when appropriate.
- Optimistic locking.
- Version validation.
- Conflict resolution where necessary.

### Scenario E: Multiple workers process the same job

Imagine the same parking-payment reconciliation job is consumed twice.

Use:

- Unique job identifiers.
- Idempotent operations.
- Atomic claiming or leases.
- Retry-safe processing.
- Dead-letter handling for repeated failures.

## 6.10 Distributed locks

Suppose a resource is shared among multiple Node.js instances.

An in-memory lock won't work.

You may consider a distributed lock.

A distributed lock allows multiple application instances to coordinate access to a shared resource through a common coordination system.

Examples of technologies include Redis-based locks and database locks.

But be careful:

A distributed lock is not automatically a guarantee of correctness.

Consider:

1. Worker A obtains a lock.
2. Worker A pauses unexpectedly.
3. Its lock expires.
4. Worker B obtains the lock and completes its operation.
5. Worker A resumes and tries to write stale data.

To guard against this, systems may use fencing tokens or other database-enforced ownership/version checks.

For many business operations, atomic database updates are simpler and more reliable than introducing a distributed lock.

**Interview takeaway:** Don't jump to distributed locks if a database atomic operation can enforce the required invariant.

## 6.11 Deadlocks

A deadlock happens when transactions wait for each other indefinitely.

Example:

```text
Transaction A:
    Locks Resource 1
    Wants Resource 2

Transaction B:
    Locks Resource 2
    Wants Resource 1
```

Both wait.

Neither can proceed.

How do we prevent this?

1. Acquire locks in a consistent order.
2. Keep transactions short.
3. Avoid unnecessary locks.
4. Avoid waiting for external API calls while holding database locks.
5. Detect deadlocks and retry aborted transactions when appropriate.

## 6.12 Payment concurrency and the distributed transaction problem

Let's return to our Parking Lot exit flow.

Consider this sequence:

```text
Customer starts payment
        |
        v
External payment provider charges money
        |
        v
Provider confirms successful payment
        |
        v
Application updates ticket
        |
        v
Application releases parking spot
```

Problem:

What if the server crashes between payment success and ticket update?

The provider has received the money, but our database still says payment is pending.

Simply starting a database transaction and keeping it open while making an external payment API call is usually a poor solution.

The external payment provider does not participate in our database transaction.

Instead, design a reliable workflow.

One possible approach:

```text
1. Create payment attempt with unique idempotency key.

2. Mark payment as PENDING in database.

3. Call payment provider.

4. Receive provider result or verify transaction status.

5. Persist confirmed payment result.

6. Complete exit and release spot through a database transaction.

7. Publish availability change using a reliable event mechanism.
```

If the application crashes:

- The payment attempt remains recorded.
- A retry can use the same idempotency key.
- A background reconciliation process can query the payment provider.
- The system can complete an interrupted state transition.

This is an example of a distributed workflow that may use a Saga-like approach.

### What is a Saga?

A Saga is a way of coordinating a business workflow composed of multiple local transactions.

For example:

```text
Reserve Spot
      |
      v
Create Ticket
      |
      v
Collect Payment
      |
      v
Confirm Exit
      |
      v
Release Spot
```

If a later step fails, the system may perform a compensating action, depending on the business rules.

For example:

- Payment failed → keep the vehicle parked.
- Payment succeeded but exit processing failed → reconcile payment and retry completion.
- Reservation expired → release the reserved spot.
- Payment must be reversed → initiate a refund, rather than pretending the original payment never happened.

A compensation is a new business operation, not necessarily a literal rollback of the external system.

### Transactional Outbox Pattern

There is another interesting problem.

Suppose:

1. Spot gets released in the database.
2. Application crashes before publishing `SPOT_AVAILABLE`.

The database is correct, but the display board doesn't get updated.

The Outbox Pattern can solve this reliability issue.

Within one database transaction:

```sql
UPDATE parking_spots
SET status = 'AVAILABLE'
WHERE id = 'C101';

INSERT INTO outbox_events (
    event_type,
    payload,
    status
)
VALUES (
    'SPOT_AVAILABLE',
    '{ "spotId": "C101" }',
    'PENDING'
);

COMMIT;
```

A background publisher reads pending events and sends them to the message broker.

After successful publishing, it marks the event as processed.

This gives us a reliable relationship between the database update and event publication.

The consumer should still be idempotent because messages can be delivered more than once.

## 6.13 Important concurrency concepts to remember

| Concept | What it solves |
|---|---|
| Race condition | Unsafe interleaving of shared operations |
| Atomic operation | Makes a state-changing operation indivisible |
| Transaction | Coordinates multiple database operations |
| Pessimistic locking | Prevents competing updates while a lock is held |
| Optimistic locking | Detects conflicting changes |
| Unique constraint | Enforces uniqueness at the database level |
| Idempotency | Makes repeated requests safe |
| Distributed lock | Coordinates operations across instances |
| Deadlock prevention | Avoids circular waiting |
| Saga | Coordinates multi-step distributed workflows |
| Outbox | Reliably publishes events related to database changes |

---

# 7. How all six concepts work together

This is the most important part of the entire lesson.

You should not learn these six topics as isolated concepts.

They are different stages of solving the same problem.

Let's take Parking Lot one last time.

## 7.1 Start with requirements

Interviewer:

> Design a parking lot that supports multiple floors, multiple vehicle types, tickets and payments.

You clarify:

- Multiple floors.
- Multiple vehicle and spot types.
- Automatic allocation.
- Hourly billing.
- Different payment methods.
- Multiple entry and exit gates.

This is **OOD problem-solving**.

## 7.2 Identify entities

From the requirements:

```text
ParkingLot
ParkingFloor
ParkingSpot
Vehicle
ParkingTicket
Payment
EntryGate
ExitGate
```

Then identify supporting classes:

```text
EntryService
ExitService
SpotAllocator
PricingStrategy
PaymentService
TicketRepository
```

This is **entity identification and responsibility assignment**.

## 7.3 Model relationships

```text
ParkingLot
    |
    | Contains
    v
ParkingFloor
    |
    | Contains
    v
ParkingSpot

Vehicle
    |
    | Associated with
    v
ParkingTicket
    |
    | References
    v
ParkingSpot
```

This is **relationship modeling**.

## 7.4 Choose design patterns

Identify where behavior can change.

| Requirement | Design choice |
|---|---|
| Different spot allocation algorithms | Strategy |
| Different pricing models | Strategy |
| Different payment providers | Adapter |
| Creating payment gateway objects | Factory |
| Display board notifications | Observer |
| Ticket lifecycle with complex transitions | State |
| Database access | Repository |

This is **design pattern selection**.

## 7.5 Implement clean code

Use:

- Small methods.
- Encapsulated state.
- Dependency injection.
- Meaningful names.
- High cohesion.
- Low coupling.
- Proper error handling.

This is **clean code**.

## 7.6 Handle concurrent requests

Suppose two cars arrive simultaneously.

You use:

- Atomic spot reservation.
- Database transactions.
- Unique constraints.
- Idempotent operations.
- Payment reconciliation.

This is **concurrency handling**.

```mermaid
flowchart TD
    A[Problem Statement] --> B[OOD Approach]
    B --> C[Entities and Relationships]
    C --> D[Clean Architecture and Patterns]
    D --> E[Machine Coding]
    E --> F[Concurrency and Reliability]
```

---

# 8. Additional concepts that make your LLD stronger

There are a few concepts worth learning alongside these six.

## 8.1 Entity vs Service vs Repository vs Value Object

Interviewers sometimes ask why something should be a service rather than a method in an entity.

Understand this distinction:

| Concept | Purpose | Parking Lot example |
|---|---|---|
| Entity | Represents an identifiable domain object | ParkingSpot |
| Value Object | Represents a value or concept without independent identity | Money |
| Domain Service | Contains domain behavior that doesn't naturally belong to one entity | Complex spot compatibility evaluation |
| Application Service | Coordinates a complete use case | EntryService |
| Repository | Abstracts persistence | TicketRepository |
| Factory | Encapsulates complex object creation | PaymentGatewayFactory |
| Strategy | Encapsulates interchangeable behavior | NearestSpotStrategy |
| Enum | Represents a fixed set of values | SpotStatus |

This separation is useful because you avoid putting every operation into an entity.

## 8.2 What is an Aggregate Root?

This is a more advanced concept from Domain-Driven Design (DDD).

An aggregate is a group of related domain objects that must maintain certain business invariants together.

The aggregate root is the object through which outside code accesses and modifies that group.

Imagine an order:

```text
Order (Aggregate Root)
   |
   +------ OrderItem
   |
   +------ OrderItem
   |
   +------ OrderItem
```

External application code should normally change order items through the `Order` object, not independently modify its internal items in ways that violate order rules.

Example:

```js
class Order {
    constructor(id) {
        this.id = id;
        this.items = [];
    }

    addItem(productId, quantity) {
        if (quantity <= 0) {
            throw new Error(
                "Quantity must be positive"
            );
        }

        this.items.push({
            productId,
            quantity
        });
    }
}
```

The order controls the consistency of its own items.

For Parking Lot, you could model a `ParkingSpot` as the root for its occupancy state and related assignment data.

Don't automatically make the entire parking lot one huge aggregate containing every ticket and payment. Large aggregates can create unnecessary locking and performance problems.

The key idea:

**Group objects around the invariants that must be protected together.**

## 8.3 UML Sequence Diagrams vs Class Diagrams

You should understand the difference.

A class diagram explains the static structure:

- Which classes exist?
- How are they related?
- What are their responsibilities?

A sequence diagram explains dynamic behavior:

- Which objects interact?
- In what order?
- Which method calls happen?
- What happens on success or failure?

Example: Parking entry sequence.

```mermaid
sequenceDiagram
    actor Driver
    participant Gate as EntryGate
    participant Service as EntryService
    participant Allocator as SpotAllocator
    participant DB as Database

    Driver->>Gate: Enter vehicle
    Gate->>Service: enterVehicle(vehicle)
    Service->>DB: Check active ticket
    DB-->>Service: No active ticket
    Service->>Allocator: Allocate compatible spot
    Allocator->>DB: Atomically reserve spot
    DB-->>Allocator: Spot reserved
    Allocator-->>Service: Allocated spot
    Service->>DB: Create parking ticket
    DB-->>Service: Ticket created
    Service-->>Gate: Entry approved
    Gate-->>Driver: Open barrier
```

For failure cases, you should also explain the alternative path:

- No available spots.
- Duplicate active vehicle.
- Reservation conflict.
- Ticket persistence failure.

A class diagram alone cannot communicate all these details.

---

# 9. Common LLD interview mistakes

These are mistakes I would specifically try to avoid during preparation.

| Mistake | Better approach |
|---|---|
| Starting to code immediately | Clarify requirements first |
| Making every noun a class | Identify identity, responsibility and lifecycle |
| Creating one God Object | Separate responsibilities |
| Using inheritance everywhere | Prefer composition when behavior doesn't require IS-A |
| Adding patterns everywhere | Introduce them when a real design problem exists |
| Making everything public | Encapsulate important state |
| Overusing getters and setters | Expose meaningful operations |
| Mixing database code with business logic | Use a persistence abstraction where useful |
| Ignoring invalid states | Enforce domain invariants |
| Ignoring concurrent requests | Use atomic operations and appropriate transactions |
| Spending too long drawing diagrams | Move to implementation when the design is clear |
| Implementing the happy path only | Test important failure cases |

One especially important mistake:

**Don't confuse good OOP with having a large number of classes.**

A design containing 8 well-designed classes is often better than one containing 25 unnecessary abstractions.

---

# 10. Your LLD interview preparation roadmap

Given that you're working with JavaScript and preparing for SDE-2-level interviews, I'd approach the learning in this order.

## Phase 1: OOP fundamentals

- Encapsulation
- Abstraction
- Inheritance
- Polymorphism
- Composition over inheritance
- SOLID principles

## Phase 2: Object modeling

- Entity and value object
- Class diagrams
- Association, aggregation and composition
- Cardinality
- Sequence diagrams
- Responsibility assignment

## Phase 3: Design patterns

- Strategy
- Factory
- Adapter
- Observer
- State
- Decorator
- Command
- Repository

## Phase 4: Implementation skills

- Clean code
- Dependency injection
- Error handling
- Testing
- Modular code structure
- Machine coding

## Phase 5: Advanced system behavior

- Race conditions
- Transactions
- Locking
- Idempotency
- Distributed locks
- Event-driven workflows
- Saga and Outbox patterns

---

# 11. Practice these LLD problems in order

Don't randomly practice 20 problems. Practice them in an order that gradually introduces new concepts.

## Beginner

### 1. Elevator System

Concepts:

- State
- Scheduling
- Object collaboration

### 2. Parking Lot

Concepts:

- Entities
- Strategy
- Factory
- Concurrency

### 3. ATM System

Concepts:

- State
- Transactions
- Validation

## Intermediate

### 4. Movie Ticket Booking

Concepts:

- Reservations
- Locking
- Concurrency
- Payment

### 5. E-commerce Shopping Cart and Order

Concepts:

- Entities
- Composition
- Pricing
- Inventory

### 6. Library Management System

Concepts:

- Relationships
- Reservation and lifecycle

## Advanced

### 7. Food Delivery System

Concepts:

- Order state machine
- Dispatch
- Events

### 8. Ride Booking System

Concepts:

- Matching strategies
- State
- Concurrency

---

# 12. Final interview cheat sheet

Before concluding, memorize this way of thinking, not the code.

| Interview question | Your thought process |
|---|---|
| How do I start? | Clarify requirements and use cases |
| What classes do I create? | Identify entities, value objects and services |
| How do I connect them? | Model relationships and ownership |
| Where do I put business logic? | Give each responsibility a suitable owner |
| How do I make it extensible? | Encapsulate changing behavior |
| Which design pattern? | Identify the design problem before choosing a pattern |
| How do I make code maintainable? | Cohesion, low coupling, meaningful naming, tests |
| What about multiple requests? | Identify invariants and enforce atomic operations |
| What if something fails? | Define rollback, retry, compensation and recovery |

## Check your readiness

Use this checklist to assess whether you can explain and apply each topic independently.

- [ ] **OOD interview approach:** Can independently clarify requirements and design the system?
- [ ] **Machine coding approach:** Can build a runnable implementation under time constraints?
- [ ] **Entity identification:** Can distinguish entities, value objects and services?
- [ ] **Relationship modeling:** Can explain association, aggregation, composition and inheritance?
- [ ] **Clean code:** Can write cohesive, encapsulated and testable JavaScript?
- [ ] **Design patterns:** Can explain the problem each pattern solves?
- [ ] **Concurrency:** Can handle race conditions, locking, atomicity and idempotency?

---

## Final recommendation

Master Parking Lot across all six concepts, then solve Movie Ticket Booking independently. Parking Lot teaches you object modeling and extensible behavior; Movie Ticket Booking forces you to apply concurrency, reservation and transactional consistency.

The next lesson should be a complete **OOD interview simulation for Movie Ticket Booking**, where you design the system yourself, explain your choices, and defend them against interviewer follow-up questions.
