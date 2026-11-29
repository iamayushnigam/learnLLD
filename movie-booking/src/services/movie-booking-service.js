const { BookingStatus, PaymentStatus } = require('../domain/constants');
const {
  BookingExpiredError,
  BookingNotFoundError,
  InvalidBookingStateError,
  PaymentFailedError,
  SeatNotFoundError,
  SeatUnavailableError,
  ShowNotFoundError,
  ValidationError,
} = require('../domain/errors');
const { Booking } = require('../domain/booking');
const { Payment } = require('../domain/payment');
const { MockPaymentProcessor } = require('./payment-processor');
const { SequentialBookingIdGenerator } = require('../strategies/booking-id-generator');

const DEFAULT_HOLD_DURATION_MS = 5 * 60 * 1000;

class MovieBookingService {
  constructor(options) {
    if (!options) {
      throw new ValidationError('Movie booking service options are required.');
    }

    const repository = options.repository;
    const paymentProcessor = options.paymentProcessor === undefined
      ? new MockPaymentProcessor()
      : options.paymentProcessor;
    const bookingIdGenerator = options.bookingIdGenerator === undefined
      ? new SequentialBookingIdGenerator()
      : options.bookingIdGenerator;
    const clock = options.clock === undefined ? () => new Date() : options.clock;
    const holdDurationMs = options.holdDurationMs === undefined
      ? DEFAULT_HOLD_DURATION_MS
      : options.holdDurationMs;

    if (
      typeof repository?.findShowById !== 'function' ||
      typeof repository?.saveBooking !== 'function' ||
      typeof repository?.findBookingById !== 'function'
    ) {
      throw new ValidationError('Repository must provide show and booking lookup/save methods.');
    }
    if (typeof paymentProcessor?.charge !== 'function') {
      throw new ValidationError('Payment processor must provide a charge method.');
    }
    if (typeof bookingIdGenerator?.generate !== 'function') {
      throw new ValidationError('Booking id generator must provide a generate method.');
    }
    if (typeof clock !== 'function') {
      throw new ValidationError('Clock must be a function.');
    }
    if (!Number.isSafeInteger(holdDurationMs) || holdDurationMs <= 0) {
      throw new ValidationError('Seat hold duration must be a positive whole number of milliseconds.');
    }

    this.repository = repository;
    this.paymentProcessor = paymentProcessor;
    this.bookingIdGenerator = bookingIdGenerator;
    this.clock = clock;
    this.holdDurationMs = holdDurationMs;
  }

  getShowAvailability(showId) {
    const show = this.#getShow(showId);
    return show.getSeatAvailability(this.#getCurrentTime());
  }

  holdSeats(showId, customerId, seatIds) {
    if (typeof customerId !== 'string' || customerId.trim() === '') {
      throw new ValidationError('Customer id must be a non-empty string.');
    }
    if (!Array.isArray(seatIds) || seatIds.length === 0) {
      throw new ValidationError('Choose at least one seat.');
    }
    if (new Set(seatIds).size !== seatIds.length) {
      throw new ValidationError('A seat can only be selected once.');
    }

    const show = this.#getShow(showId);
    const now = this.#getCurrentTime();
    const expiresAt = new Date(now.getTime() + this.holdDurationMs);
    const seats = seatIds.map((seatId) => {
      const seat = show.getSeatById(seatId);
      if (!seat) throw new SeatNotFoundError(`Seat ${seatId} is not part of show ${showId}.`);
      return seat;
    });

    const bookingId = this.bookingIdGenerator.generate();
    if (typeof bookingId !== 'string' || bookingId.trim() === '') {
      throw new ValidationError('Booking id generator returned an invalid id.');
    }
    if (this.repository.findBookingById(bookingId)) {
      throw new ValidationError(`Booking id generator returned a duplicate id: ${bookingId}.`);
    }

    const amountCents = seats.reduce((total, seat) => total + seat.priceCents, 0);
    if (!Number.isSafeInteger(amountCents)) {
      throw new ValidationError('Booking total exceeds the safe integer range.');
    }
    const booking = new Booking(
      bookingId,
      customerId,
      showId,
      seatIds,
      amountCents,
      now,
      expiresAt,
    );
    const heldSeats = [];

    try {
      for (const seat of seats) {
        seat.hold(booking.id, expiresAt, now);
        heldSeats.push(seat);
      }
    } catch (error) {
      for (const heldSeat of heldSeats) {
        heldSeat.release(booking.id);
      }
      throw error;
    }

    this.repository.saveBooking(booking);
    return booking;
  }

  confirmBooking(bookingId) {
    const booking = this.#getBooking(bookingId);
    if (booking.status !== BookingStatus.PENDING) {
      throw new InvalidBookingStateError(`Booking ${bookingId} is ${booking.status}.`);
    }

    const now = this.#getCurrentTime();
    const show = this.#getShow(booking.showId);
    if (booking.expiresAt <= now) {
      this.#expireBooking(booking, show, now);
      throw new BookingExpiredError(`Booking ${bookingId} has expired.`);
    }

    const seats = this.#getBookingSeats(show, booking);
    if (seats.some((seat) => !seat.isHeldBy(booking.id, now))) {
      this.#expireBooking(booking, show, now);
      throw new BookingExpiredError(`The seat hold for booking ${bookingId} has expired.`);
    }

    let payment;
    try {
      payment = this.paymentProcessor.charge(booking.id, booking.amountCents);
    } catch (error) {
      this.#cancelPendingBooking(booking, show);
      throw error;
    }

    if (
      !(payment instanceof Payment) ||
      payment.bookingId !== booking.id ||
      payment.amountCents !== booking.amountCents
    ) {
      this.#cancelPendingBooking(booking, show);
      throw new ValidationError('Payment processor returned an invalid payment.');
    }

    if (payment.status === PaymentStatus.DECLINED) {
      this.#cancelPendingBooking(booking, show);
      throw new PaymentFailedError(payment);
    }

    for (const seat of seats) {
      seat.confirm(booking.id, now);
    }
    booking.confirm(payment.id);
    this.repository.saveBooking(booking);
    return booking;
  }

  cancelBooking(bookingId) {
    const booking = this.#getBooking(bookingId);
    if (booking.status !== BookingStatus.PENDING) {
      throw new InvalidBookingStateError(`Booking ${bookingId} is ${booking.status}.`);
    }

    const show = this.#getShow(booking.showId);
    this.#cancelPendingBooking(booking, show);
    return booking;
  }

  #getShow(showId) {
    const show = this.repository.findShowById(showId);
    if (!show) throw new ShowNotFoundError(`Show ${showId} was not found.`);
    return show;
  }

  #getBooking(bookingId) {
    const booking = this.repository.findBookingById(bookingId);
    if (!booking) throw new BookingNotFoundError(`Booking ${bookingId} was not found.`);
    return booking;
  }

  #getBookingSeats(show, booking) {
    return booking.seatIds.map((seatId) => {
      const seat = show.getSeatById(seatId);
      if (!seat) throw new SeatNotFoundError(`Seat ${seatId} is not part of show ${show.id}.`);
      return seat;
    });
  }

  #expireBooking(booking, show, now) {
    this.#releaseSeats(show, booking);
    booking.expire(now);
    this.repository.saveBooking(booking);
  }

  #cancelPendingBooking(booking, show) {
    this.#releaseSeats(show, booking);
    booking.cancel();
    this.repository.saveBooking(booking);
  }

  #releaseSeats(show, booking) {
    for (const seat of this.#getBookingSeats(show, booking)) {
      seat.release(booking.id);
    }
  }

  #getCurrentTime() {
    const now = this.clock();
    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
      throw new ValidationError('Clock must return a valid Date.');
    }
    return new Date(now);
  }
}

module.exports = { MovieBookingService };
