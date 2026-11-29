const { ShowSeatStatus } = require('./constants');
const { SeatHoldExpiredError, SeatUnavailableError, ValidationError } = require('./errors');

class ShowSeat {
  #bookingId = null;
  #heldUntil = null;
  #status = ShowSeatStatus.AVAILABLE;

  constructor(seat, priceCents) {
    if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
      throw new ValidationError('Seat price must be a non-negative whole number of cents.');
    }

    this.seatId = seat.id;
    this.row = seat.row;
    this.number = seat.number;
    this.type = seat.type;
    this.priceCents = priceCents;
  }

  get status() {
    return this.#status;
  }

  getStatus(now) {
    if (this.#status === ShowSeatStatus.HELD && now >= this.#heldUntil) {
      return ShowSeatStatus.AVAILABLE;
    }
    return this.#status;
  }

  hold(bookingId, heldUntil, now) {
    this.#clearExpiredHold(now);
    if (this.#status !== ShowSeatStatus.AVAILABLE) {
      throw new SeatUnavailableError(`Seat ${this.seatId} is not available.`);
    }
    if (
      typeof bookingId !== 'string' ||
      !(heldUntil instanceof Date) ||
      Number.isNaN(heldUntil.getTime()) ||
      !(now instanceof Date) ||
      Number.isNaN(now.getTime()) ||
      heldUntil <= now
    ) {
      throw new ValidationError('A valid booking id and future seat-hold expiry are required.');
    }

    this.#status = ShowSeatStatus.HELD;
    this.#bookingId = bookingId;
    this.#heldUntil = new Date(heldUntil);
  }

  isHeldBy(bookingId, now) {
    return (
      this.#status === ShowSeatStatus.HELD &&
      this.#bookingId === bookingId &&
      now < this.#heldUntil
    );
  }

  confirm(bookingId, now) {
    if (!this.isHeldBy(bookingId, now)) {
      throw new SeatHoldExpiredError(`The hold for seat ${this.seatId} is no longer active.`);
    }
    this.#status = ShowSeatStatus.BOOKED;
    this.#bookingId = null;
    this.#heldUntil = null;
  }

  release(bookingId) {
    if (this.#status !== ShowSeatStatus.HELD || this.#bookingId !== bookingId) {
      return false;
    }
    this.#status = ShowSeatStatus.AVAILABLE;
    this.#bookingId = null;
    this.#heldUntil = null;
    return true;
  }

  #clearExpiredHold(now) {
    if (this.#status === ShowSeatStatus.HELD && now >= this.#heldUntil) {
      this.#status = ShowSeatStatus.AVAILABLE;
      this.#bookingId = null;
      this.#heldUntil = null;
    }
  }
}

module.exports = { ShowSeat };
