# Movie Booking System LLD — JavaScript

This project is a small, runnable **Low-Level Design (LLD)** for booking movie tickets. It uses CommonJS (`require` and `module.exports`) and focuses on the part interviewers usually care about most: **two customers must never successfully book the same seat for the same show**.

The code includes a movie/theater/screen catalog, show-specific seat inventory, temporary seat holds, bookings, a payment seam, and beginner-friendly UML and explanations. The payment processor is a synchronous mock; this is a design exercise, not a production ticketing website.

## What are we building?

A customer chooses a movie showtime, selects seats, and pays. The system temporarily holds chosen seats so another customer cannot take them while payment is being completed.

```text
Movie: The Sample Adventure
Theater: Central Cinema
Show: 6:00 PM in Screen 1
Seats: A1 (standard) + B1 (premium)
Total: $30.00
```

The price is stored as integer **cents** (`1200` means `$12.00`) to avoid floating-point money errors.

## Run it

Requirements: Node.js 20 or newer. No third-party packages are needed.

```bash
cd movie-booking
npm test
npm start
```

## Scope and assumptions

### Included in this learning version

- Movies, theaters, screens, seats, and scheduled shows.
- Different prices for standard, premium, and recliner seats.
- Browse a show's seat availability.
- Hold one or more seats for one customer for a limited time.
- Confirm a pending booking after an approved payment.
- Release seats when a pending booking is cancelled, payment is declined, or its hold expires.
- Reject overlapping shows assigned to the same screen.

### Not included

- HTTP routes, user sign-in, discounts, refunds, food orders, tickets/QR codes, notifications, or a real payment provider.
- Persistent data: restarting the process clears this in-memory example.
- Multi-process/database concurrency. The in-memory implementation is synchronous and single-process.
- Automatic background cleanup. Expired holds appear available immediately and are cleared when the seat is held again; a stale booking is marked expired when it is confirmed.

Clarify these assumptions with an interviewer before adding more features. A good LLD interview starts with a small, correct core.

## The simple story

1. `Movie` describes the film.
2. A `Theater` owns `Screen`s; each screen has physical `Seat`s.
3. A `Show` means one movie at one screen at one time. It creates a separate `ShowSeat` for each physical seat, because seat availability is different for every show.
4. `MovieBookingService.holdSeats()` temporarily locks the selected show seats and creates a pending `Booking`.
5. `confirmBooking()` asks the payment processor to charge the exact total. If approved, the seats become booked and the booking becomes confirmed.
6. If payment is declined, the booking is cancelled and its holds are released. If time runs out, the hold expires and somebody else can choose those seats.

## Quick API example

```js
const {
  InMemoryMovieBookingRepository,
  MockPaymentProcessor,
  Movie,
  MovieBookingService,
  Screen,
  Seat,
  SeatType,
  SequentialBookingIdGenerator,
  Show,
  Theater,
} = require('./src');

const repository = new InMemoryMovieBookingRepository();
const screen = new Screen('SCREEN-1', 'Screen 1', [
  new Seat('A1', 'A', 1, SeatType.STANDARD),
]);
const theater = new Theater('THEATER-1', 'Central Cinema', '123 Main Street', [screen]);
const movie = new Movie('MOVIE-1', 'The Sample Adventure', 120);
const show = new Show(
  'SHOW-1',
  movie.id,
  screen,
  new Date('2026-12-01T18:00:00Z'),
  new Date('2026-12-01T20:00:00Z'),
  { [SeatType.STANDARD]: 1200 },
);

repository.saveMovie(movie);
repository.saveTheater(theater);
repository.saveShow(show);

const bookingService = new MovieBookingService({
  repository,
  paymentProcessor: new MockPaymentProcessor(),
  bookingIdGenerator: new SequentialBookingIdGenerator(),
});

const pending = bookingService.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);
const confirmed = bookingService.confirmBooking(pending.id);
console.log(confirmed.status, confirmed.amountCents);
```

The `Show` constructor receives an explicit end time. Real systems may compute it from movie duration plus trailers/intermission, but keeping it explicit makes screen schedule-conflict checks easy to understand.

## UML class diagram

```mermaid
classDiagram
  class Movie {
    +id string
    +title string
    +durationMinutes number
    +language string
  }
  class Theater {
    +id string
    +name string
    +address string
    +screens Screen[]
  }
  class Screen {
    +id string
    +name string
    +seats Seat[]
  }
  class Seat {
    +id string
    +row string
    +number number
    +type SeatType
  }
  class Show {
    +id string
    +movieId string
    +screenId string
    +startsAt Date
    +endsAt Date
    +getSeatById(id) ShowSeat
    +getSeatAvailability(now) SeatAvailability[]
  }
  class ShowSeat {
    +seatId string
    +priceCents number
    -status ShowSeatStatus
    -bookingId string
    -heldUntil Date
    +hold(bookingId, heldUntil, now)
    +isHeldBy(bookingId, now) boolean
    +confirm(bookingId, now)
    +release(bookingId) boolean
    +getStatus(now) ShowSeatStatus
  }
  class Booking {
    +id string
    +customerId string
    +showId string
    +seatIds string[]
    +amountCents number
    +createdAt Date
    +expiresAt Date
    +status BookingStatus
    +paymentId string
    +confirm(paymentId)
    +cancel()
    +expire(now) boolean
  }
  class Payment {
    +id string
    +bookingId string
    +amountCents number
    +status PaymentStatus
  }
  class MovieBookingService {
    -repository
    -paymentProcessor
    -bookingIdGenerator
    -clock
    -holdDurationMs
    +getShowAvailability(showId) SeatAvailability[]
    +holdSeats(showId, customerId, seatIds) Booking
    +confirmBooking(bookingId) Booking
    +cancelBooking(bookingId) Booking
  }
  class MovieBookingRepository {
    <<contract>>
    +findShowById(id) Show
    +saveBooking(booking)
    +findBookingById(id) Booking
  }
  class InMemoryMovieBookingRepository {
    -movies Map
    -theaters Map
    -shows Map
    -bookings Map
  }
  class PaymentProcessor {
    <<contract>>
    +charge(bookingId, amountCents) Payment
  }
  class MockPaymentProcessor {
    +charge(bookingId, amountCents) Payment
  }
  class BookingIdGenerator {
    <<contract>>
    +generate() string
  }
  class SequentialBookingIdGenerator {
    +generate() string
  }
  class SeatType {
    <<enumeration>>
    STANDARD
    PREMIUM
    RECLINER
  }
  class ShowSeatStatus {
    <<enumeration>>
    AVAILABLE
    HELD
    BOOKED
  }
  class BookingStatus {
    <<enumeration>>
    PENDING
    CONFIRMED
    CANCELLED
    EXPIRED
  }

  Theater "1" *-- "1..*" Screen : owns
  Screen "1" *-- "1..*" Seat : physical layout
  Show "*" --> "1" Movie : schedules
  Show "*" --> "1" Screen : plays on
  Show "1" *-- "1..*" ShowSeat : owns show inventory
  ShowSeat "*" --> "1" Seat : represents
  Booking "*" --> "1" Show : reserves seats in
  Booking ..> Payment : confirmed by
  MovieBookingService --> MovieBookingRepository : reads/writes
  MovieBookingService --> PaymentProcessor : charges
  MovieBookingService --> BookingIdGenerator : creates ids
  InMemoryMovieBookingRepository ..|> MovieBookingRepository
  MockPaymentProcessor ..|> PaymentProcessor
  SequentialBookingIdGenerator ..|> BookingIdGenerator
  ShowSeat ..> ShowSeatStatus
  Booking ..> BookingStatus
  Seat ..> SeatType
```

### How to read the diagram

- **`Movie`, `Theater`, `Screen`, and `Seat` are catalog concepts.** A physical seat (like `A1`) is part of a screen, not a particular show.
- **`Show` creates the per-show inventory.** `ShowSeat` is not another physical chair. It is the availability/price record for one physical seat during one show. The seat can be booked for the 6 PM showing but available for the 9 PM showing.
- **`Booking` is a customer's reservation attempt.** It points to one show, contains one or more seat ids, the total price, a hold expiration, and a lifecycle status.
- **`MovieBookingService` is the use-case coordinator.** It runs hold, payment, confirmation, cancellation, and expiry flows. The service does not directly own database details.
- **`MovieBookingRepository` is a contract.** JavaScript has no built-in interface keyword; any object that provides the required methods can be injected. `InMemoryMovieBookingRepository` is the current implementation.
- **`PaymentProcessor` and `BookingIdGenerator` are also contracts.** We can replace the mock payment processor and sequential ids without rewriting booking rules.
- **`*--` means ownership/composition.** A screen owns its seat layout; a show owns its own seat inventory. **`-->` means a reference.** **`..>` means a temporary use.** **`..|>` means implementation of a contract.**
- The enum-like types are frozen JavaScript objects from `src/domain/enums.js`; JavaScript does not have a native `enum` keyword.

## Sequence diagram: hold seats

```mermaid
sequenceDiagram
  actor Customer
  participant Service as MovieBookingService
  participant Repo as MovieBookingRepository
  participant Show
  participant Seats as ShowSeat records
  Customer->>Service: holdSeats(showId, customerId, [A1, B1])
  Service->>Repo: findShowById(showId)
  Repo-->>Service: Show
  Service->>Show: find A1 and B1; read prices
  Show-->>Service: ShowSeat records
  Service->>Service: calculate total and expiry
  loop each selected seat
    Service->>Seats: hold(bookingId, expiresAt, now)
    Seats-->>Service: held or SeatUnavailableError
  end
  Service->>Repo: saveBooking(PENDING booking)
  Repo-->>Service: saved booking
  Service-->>Customer: booking id, seats, price, expiry
```

If any seat cannot be held, the service releases the earlier seats it acquired in this attempt and returns an error. This gives the in-memory operation all-or-nothing behavior within one synchronous process.

## Sequence diagram: payment and confirmation

```mermaid
sequenceDiagram
  actor Customer
  participant Service as MovieBookingService
  participant Repo as MovieBookingRepository
  participant Payment as PaymentProcessor
  participant Seats as ShowSeat records
  Customer->>Service: confirmBooking(bookingId)
  Service->>Repo: findBookingById(bookingId)
  Repo-->>Service: PENDING booking
  Service->>Service: check booking expiry
  Service->>Seats: verify every seat is held by this booking
  Seats-->>Service: all holds active
  Service->>Payment: charge(bookingId, amountCents)
  Payment-->>Service: Payment APPROVED or DECLINED
  alt payment approved
    loop each selected seat
      Service->>Seats: confirm(bookingId, now)
    end
    Service->>Service: booking.confirm(paymentId)
    Service->>Repo: saveBooking(CONFIRMED)
    Service-->>Customer: confirmed booking
  else payment declined
    Service->>Seats: release all matching holds
    Service->>Service: booking.cancel()
    Service->>Repo: saveBooking(CANCELLED)
    Service-->>Customer: PaymentFailedError
  end
```

The code uses a synchronous mock so the sequence is easy to follow. A real network payment is asynchronous and cannot share a normal database transaction; see the production notes below.

## State diagrams

### One seat for one show

```text
AVAILABLE -- hold --> HELD -- successful payment --> BOOKED
    ^                  |
    |                  +-- customer cancels ------+
    |                  +-- payment declines -----+
    +------ hold timeout / release ---------------+

BOOKED -- no transition back in this simplified design
```

### Booking

```text
PENDING -- payment approved --> CONFIRMED
PENDING -- customer cancels --> CANCELLED
PENDING -- payment declined --> CANCELLED
PENDING -- hold expires -----> EXPIRED

CONFIRMED, CANCELLED, EXPIRED -- no further transition
```

Expired holds are checked lazily: availability reports a timed-out hold as `AVAILABLE`; when a new hold tries to claim it, `ShowSeat` clears the old lock. If the stale booking later tries to confirm, the service marks it `EXPIRED`.

## Who owns each rule?

### `Movie`, `Theater`, `Screen`, `Seat`

These are catalog entities. A `Screen` has a list of physical seats. `Theater` owns screens. In this example, a screen id is globally unique so shows can refer to it without a composite key.

### `Show` and `ShowSeat`

`Show` binds a movie to a screen and a time window. It creates one `ShowSeat` per screen seat with that show's price. `ShowSeat` owns the lock state for that seat/show pair:

- `AVAILABLE`: nobody currently holds or booked it.
- `HELD`: one pending booking owns a temporary lock until `heldUntil`.
- `BOOKED`: payment succeeded and the sale is complete.

The lock stores the owning booking id. That is important: one customer's cancellation must never release another customer's lock.

### `Booking`

A booking owns a customer's chosen seat ids, amount, expiry, payment reference, and status. It controls its lifecycle transitions; it does not decide availability on its own.

### `MovieBookingService`

This coordinates actions in the correct order:

1. Validate the requested show, customer, and unique seat ids.
2. Read the selected show-seat records and calculate the integer-cent total.
3. Lock every seat for the same booking id and expiry.
4. Persist a pending booking.
5. On confirmation, verify the hold is still valid before asking for payment.
6. On approval, mark seats booked and the booking confirmed.
7. On decline, cancellation, or expiry, release only the holds belonging to that booking.

## Important invariants

1. A seat is available/held/booked **per show**, not globally.
2. A show uses exactly the seat ids and types defined by its screen.
3. A screen cannot have overlapping shows.
4. A seat can be held by only one pending booking at a time.
5. A booking has a non-empty, duplicate-free seat selection and a non-negative integer-cent total.
6. Every held seat records the booking id that owns its hold.
7. Only an active hold can be confirmed; only an approved payment can confirm a booking.
8. A failed/cancelled/expired booking releases only its own holds.
9. A booked seat stays booked in this model; refunds and cancellation of confirmed tickets are intentionally out of scope.

## Patterns used

- **Repository pattern:** the service works through repository methods rather than knowing about `Map`. A database repository can replace the in-memory one.
- **Strategy pattern:** payment and booking-id generation are replaceable collaborators. The mock processor and sequential ID generator are simple implementations of those contracts.
- **Dependency injection:** repository, payment processor, id generator, clock, and hold duration are passed to the service. Tests control time and payment outcomes without sleeping or calling a real provider.
- **Composition:** a theater owns screens, a screen owns its physical seats, and a show owns its own `ShowSeat` inventory.
- **Encapsulation:** `ShowSeat` keeps its lock owner and expiry private so callers cannot accidentally clear another booking's lock.

Patterns are useful here because they isolate change. Do not add a pattern only to make the class diagram look larger.

## Interview walkthrough

### Step 1: Clarify the requirements

Ask about multiple theaters/screens, showtimes, seat categories/pricing, temporary holds, payment, booking cancellation, and whether confirmed tickets can be refunded. State which concerns are out of scope.

### Step 2: Identify the tricky requirement

The hard part is not storing movie titles. It is avoiding double booking when two people select the same seat. Model inventory by `(showId, seatId)`, not just by `seatId`.

### Step 3: Draw the domain

Draw `Theater -> Screen -> Seat` for the physical catalog, then `Show -> ShowSeat` for per-show availability, then `Booking` and the service collaborators.

### Step 4: Explain the booking lifecycle

Use the hold first, payment second, confirm last flow. Explain what happens when payment fails or a hold expires.

### Step 5: Implement one happy path and failure paths

Code `holdSeats()` and `confirmBooking()` first. Then cover duplicate seat selections, partial hold rollback, payment decline, timeout, cancellation, and unknown ids.

### Step 6: Discuss the production concurrency boundary

The in-memory code is synchronous, so the loop cannot be interleaved by another JavaScript request in the same process. It is **not** safe across multiple server instances or with asynchronous persistence. Production must claim all seats atomically in durable storage.

## Data model and persistence sketch

One possible relational design:

```text
Movie(movie_id PK, title, duration_minutes, language)
Theater(theater_id PK, name, address)
Screen(screen_id PK, theater_id FK, name)
Seat(seat_id PK, screen_id FK, row, number, type)
Show(show_id PK, movie_id FK, screen_id FK, starts_at, ends_at)
ShowSeat(show_id FK, seat_id FK, price_cents, status, booking_id, held_until,
         PRIMARY KEY(show_id, seat_id))
Booking(booking_id PK, customer_id, show_id FK, status, amount_cents,
        expires_at, payment_id)
Payment(payment_id PK, booking_id FK, amount_cents, status)
```

Useful constraints/indexes:

- Unique `(show_id, seat_id)` in `ShowSeat`.
- Index shows by `(movie_id, starts_at)` and `(screen_id, starts_at)`.
- Unique booking ids and payment transaction ids.
- A database constraint/locking strategy that prevents two active bookings for one `(show_id, seat_id)`.
- Integer cents for all money columns.

The diagram's repository stores these related records in one in-memory class to keep the lesson focused. A production codebase may split catalog, show inventory, and booking repositories.

## Concurrency and real payment: what to say in an interview

### Why `check then update` is unsafe in a distributed service

Two servers can both read `AVAILABLE` before either writes `HELD`; both might then accept a booking. A JavaScript `Map` check alone cannot coordinate multiple processes.

### Atomic seat hold

Use a database transaction and row locks or a conditional update such as:

```sql
UPDATE show_seat
SET status = 'HELD', booking_id = ?, held_until = ?
WHERE show_id = ? AND seat_id = ? AND
      (status = 'AVAILABLE' OR (status = 'HELD' AND held_until <= ?));
```

Require exactly one affected row per requested seat. If any seat cannot be claimed, roll back the transaction so no partial hold remains. A unique constraint protects the data, but the transaction/conditional update is what makes a multi-seat claim atomic.

### Payment is not part of a database transaction

Do not hold database locks open while calling an external payment provider. A production flow commonly:

1. Atomically claim the seats and persist a `PENDING` booking with an expiry.
2. Call the payment provider with an idempotency key (often the booking id).
3. If approved, atomically confirm the booking and seats.
4. If declined, release the seats.
5. If the provider approved but the database confirmation failed, reconcile and refund/void the payment. This is a **saga/compensation** problem, not something a normal SQL transaction can solve.
6. Use an outbox/worker or reconciliation job for timeouts and uncertain provider outcomes.

This project keeps payment synchronous and mocked so you can focus on the LLD core. It does not pretend the in-memory flow is a complete distributed payment system.

## Complexity

Let `S` be the number of seats in a screen and `K` the number selected by a customer:

- Map lookup for a show/booking/seat: average `O(1)`.
- Get a full availability map: `O(S)`.
- Hold, confirm, or release `K` selected seats: `O(K)`.
- Detect show overlap in this simple repository: `O(number of shows)`; an indexed calendar/sorted structure can reduce scheduling search.

## Folder map

| Path | Responsibility |
| --- | --- |
| `src/domain/enums.js` | Seat, booking, and payment states. |
| `src/domain/movie.js`, `theater.js`, `screen.js`, `seat.js` | Catalog entities. |
| `src/domain/show.js`, `show-seat.js` | Showtime and per-show seat inventory/locking rules. |
| `src/domain/booking.js`, `payment.js`, `errors.js` | Booking/payment state and domain errors. |
| `src/repositories/in-memory-movie-booking-repository.js` | In-memory catalog and booking storage. |
| `src/services/movie-booking-service.js` | Hold, confirm, cancel, expiry, and availability use cases. |
| `src/services/payment-processor.js` | Mock payment provider. |
| `src/strategies/booking-id-generator.js` | Predictable ids for learning and tests. |
| `src/demo.js` | End-to-end sample. |
| `test/movie-booking.test.js` | Seat conflict, payment, expiry, cancellation, and schedule tests. |

## What should you code in an interview?

You generally do not need to implement a complete movie-ticket website. Clarify requirements, draw the entity/state/sequence diagrams, and code:

1. `ShowSeat` with `hold`, `confirm`, and `release`.
2. `Booking` with `PENDING`, `CONFIRMED`, `CANCELLED`, and `EXPIRED`.
3. `holdSeats()` with duplicate checks and rollback if any seat is unavailable.
4. `confirmBooking()` with expiry and payment handling.
5. A short test or example proving two customers cannot hold the same seat.

Then explain how a database transaction/conditional update solves multi-server races and how payment compensation works. That is a stronger interview answer than trying to code every production service.

## Practice extensions

- Add confirmed-ticket cancellation and refund policy.
- Add seat-category pricing rules, taxes, fees, coupons, and group limits.
- Add search by city, movie, language, date, and theater.
- Add customer accounts, booking history, and notifications.
- Replace the synchronous mock payment processor with an asynchronous adapter and idempotent workflow.
- Replace the in-memory repository with a database implementation and concurrency tests.
