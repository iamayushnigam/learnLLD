const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  BookingExpiredError,
  BookingStatus,
  InMemoryMovieBookingRepository,
  InvalidBookingStateError,
  MockPaymentProcessor,
  Movie,
  MovieBookingService,
  PaymentFailedError,
  PaymentStatus,
  Screen,
  Seat,
  SeatNotFoundError,
  SeatType,
  SeatUnavailableError,
  SequentialBookingIdGenerator,
  Show,
  ShowScheduleConflictError,
  ShowSeatStatus,
  Theater,
  ValidationError,
} = require('../src');

function createSystem({
  shouldApprove = () => true,
  holdDurationMs = 5 * 60 * 1000,
  bookingIdGenerator = new SequentialBookingIdGenerator(),
} = {}) {
  let now = new Date('2026-12-01T17:00:00.000Z');
  const repository = new InMemoryMovieBookingRepository();
  const seats = [
    new Seat('A1', 'A', 1, SeatType.STANDARD),
    new Seat('A2', 'A', 2, SeatType.STANDARD),
    new Seat('B1', 'B', 1, SeatType.PREMIUM),
    new Seat('C1', 'C', 1, SeatType.RECLINER),
  ];
  const screen = new Screen('SCREEN-1', 'Screen 1', seats);
  const theater = new Theater('THEATER-1', 'Central Cinema', '123 Main Street', [screen]);
  const movie = new Movie('MOVIE-1', 'The Sample Adventure', 120);
  const show = new Show(
    'SHOW-1',
    movie.id,
    screen,
    new Date('2026-12-01T18:00:00.000Z'),
    new Date('2026-12-01T20:00:00.000Z'),
    {
      [SeatType.STANDARD]: 1200,
      [SeatType.PREMIUM]: 1800,
      [SeatType.RECLINER]: 2500,
    },
  );
  repository.saveMovie(movie);
  repository.saveTheater(theater);
  repository.saveShow(show);

  const service = new MovieBookingService({
    repository,
    paymentProcessor: new MockPaymentProcessor({ shouldApprove }),
    bookingIdGenerator,
    clock: () => now,
    holdDurationMs,
  });

  return {
    repository,
    service,
    show,
    setTime: (value) => { now = new Date(value); },
  };
}

test('holds selected seats and calculates the total in cents', () => {
  const { service } = createSystem();

  const booking = service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1', 'B1']);

  assert.equal(booking.status, BookingStatus.PENDING);
  assert.equal(booking.amountCents, 3000);
  assert.deepEqual(booking.seatIds, ['A1', 'B1']);
  assert.deepEqual(
    service.getShowAvailability('SHOW-1').map((seat) => seat.status),
    [
      ShowSeatStatus.HELD,
      ShowSeatStatus.AVAILABLE,
      ShowSeatStatus.HELD,
      ShowSeatStatus.AVAILABLE,
    ],
  );
});

test('confirms payment and marks seats as booked', () => {
  const { service } = createSystem();
  const pending = service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);

  const confirmed = service.confirmBooking(pending.id);

  assert.equal(confirmed.status, BookingStatus.CONFIRMED);
  assert.equal(confirmed.paymentId, 'PAY-1');
  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.BOOKED);
});

test('a seat cannot be held by two pending bookings', () => {
  const { service } = createSystem();
  service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);

  assert.throws(
    () => service.holdSeats('SHOW-1', 'CUSTOMER-2', ['A1']),
    SeatUnavailableError,
  );
});

test('rolls back earlier seat holds when a later selected seat is unavailable', () => {
  const { service } = createSystem();
  service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A2']);

  assert.throws(
    () => service.holdSeats('SHOW-1', 'CUSTOMER-2', ['A1', 'A2']),
    SeatUnavailableError,
  );
  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.AVAILABLE);
  assert.equal(service.getShowAvailability('SHOW-1')[1].status, ShowSeatStatus.HELD);
});

test('a declined payment cancels the booking and releases its seats', () => {
  const { service } = createSystem({ shouldApprove: () => false });
  const pending = service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);

  assert.throws(
    () => service.confirmBooking(pending.id),
    (error) => error instanceof PaymentFailedError &&
      error.payment.status === PaymentStatus.DECLINED,
  );
  assert.equal(pending.status, BookingStatus.CANCELLED);
  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.AVAILABLE);
});

test('an expired hold becomes available and cannot be confirmed', () => {
  const { service, setTime } = createSystem({ holdDurationMs: 60_000 });
  const pending = service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);
  setTime('2026-12-01T17:01:00.000Z');

  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.AVAILABLE);
  assert.throws(() => service.confirmBooking(pending.id), BookingExpiredError);
  assert.equal(pending.status, BookingStatus.EXPIRED);
});

test('allows another customer to hold a seat after the earlier hold expires', () => {
  const { service, setTime } = createSystem({ holdDurationMs: 60_000 });
  const oldBooking = service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);
  setTime('2026-12-01T17:01:00.000Z');

  const newBooking = service.holdSeats('SHOW-1', 'CUSTOMER-2', ['A1']);

  assert.equal(newBooking.status, BookingStatus.PENDING);
  assert.throws(() => service.confirmBooking(oldBooking.id), BookingExpiredError);
  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.HELD);
});

test('cancelling a pending booking releases seats and prevents confirmation', () => {
  const { service } = createSystem();
  const pending = service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1']);

  service.cancelBooking(pending.id);

  assert.equal(pending.status, BookingStatus.CANCELLED);
  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.AVAILABLE);
  assert.throws(() => service.confirmBooking(pending.id), InvalidBookingStateError);
});

test('rejects duplicate and unknown seat selections before holding anything', () => {
  const { service } = createSystem();

  assert.throws(
    () => service.holdSeats('SHOW-1', 'CUSTOMER-1', ['A1', 'A1']),
    ValidationError,
  );
  assert.throws(
    () => service.holdSeats('SHOW-1', 'CUSTOMER-1', ['MISSING']),
    SeatNotFoundError,
  );
  assert.equal(service.getShowAvailability('SHOW-1')[0].status, ShowSeatStatus.AVAILABLE);
});

test('rejects overlapping shows on the same screen', () => {
  const { repository } = createSystem();
  const screen = repository.findTheaterById('THEATER-1').screens[0];
  const overlapping = new Show(
    'SHOW-2',
    'MOVIE-1',
    screen,
    new Date('2026-12-01T19:30:00.000Z'),
    new Date('2026-12-01T21:30:00.000Z'),
    {
      [SeatType.STANDARD]: 1200,
      [SeatType.PREMIUM]: 1800,
      [SeatType.RECLINER]: 2500,
    },
  );

  assert.throws(() => repository.saveShow(overlapping), ShowScheduleConflictError);
});
