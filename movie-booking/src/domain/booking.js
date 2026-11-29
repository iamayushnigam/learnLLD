const { BookingStatus } = require('./constants');
const { InvalidBookingStateError, ValidationError } = require('./errors');

class Booking {
  constructor(id, customerId, showId, seatIds, amountCents, createdAt, expiresAt) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Booking id must be a non-empty string.');
    }
    if (typeof customerId !== 'string' || customerId.trim() === '') {
      throw new ValidationError('Customer id must be a non-empty string.');
    }
    if (typeof showId !== 'string' || showId.trim() === '') {
      throw new ValidationError('Show id must be a non-empty string.');
    }
    if (
      !Array.isArray(seatIds) ||
      seatIds.length === 0 ||
      seatIds.some((seatId) => typeof seatId !== 'string' || seatId.trim() === '')
    ) {
      throw new ValidationError('A booking must contain one or more seat ids.');
    }
    if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
      throw new ValidationError('Booking amount must be a non-negative integer number of cents.');
    }
    if (!(createdAt instanceof Date) || Number.isNaN(createdAt.getTime())) {
      throw new ValidationError('Booking creation time must be a valid Date.');
    }
    if (
      !(expiresAt instanceof Date) ||
      Number.isNaN(expiresAt.getTime()) ||
      expiresAt <= createdAt
    ) {
      throw new ValidationError('Booking expiry must be after its creation time.');
    }

    this.id = id.trim();
    this.customerId = customerId.trim();
    this.showId = showId.trim();
    this.seatIds = Object.freeze([...seatIds]);
    this.amountCents = amountCents;
    this.createdAt = new Date(createdAt);
    this.expiresAt = new Date(expiresAt);
    this.status = BookingStatus.PENDING;
    this.paymentId = null;
  }

  confirm(paymentId) {
    if (this.status !== BookingStatus.PENDING) {
      throw new InvalidBookingStateError(`Booking ${this.id} is not pending.`);
    }
    if (typeof paymentId !== 'string' || paymentId.trim() === '') {
      throw new ValidationError('A payment id is required to confirm a booking.');
    }
    this.paymentId = paymentId;
    this.status = BookingStatus.CONFIRMED;
  }

  cancel() {
    if (this.status !== BookingStatus.PENDING) {
      throw new InvalidBookingStateError(`Booking ${this.id} is not pending.`);
    }
    this.status = BookingStatus.CANCELLED;
  }

  expire(now) {
    if (this.status !== BookingStatus.PENDING || now < this.expiresAt) {
      return false;
    }
    this.status = BookingStatus.EXPIRED;
    return true;
  }
}

module.exports = { Booking };
