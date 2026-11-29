const { ValidationError } = require('../domain/errors');

class SequentialBookingIdGenerator {
  constructor(startAt = 1) {
    if (!Number.isSafeInteger(startAt) || startAt < 1) {
      throw new ValidationError('Booking id counter must be a positive whole number.');
    }
    this.nextValue = startAt;
  }

  generate() {
    if (!Number.isSafeInteger(this.nextValue)) {
      throw new ValidationError('Booking id counter exceeded the safe integer range.');
    }
    const id = `BOOKING-${this.nextValue}`;
    this.nextValue += 1;
    return id;
  }
}

module.exports = { SequentialBookingIdGenerator };
