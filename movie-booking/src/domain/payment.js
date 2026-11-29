const { PaymentStatus } = require('./constants');
const { ValidationError } = require('./errors');

class Payment {
  constructor(id, bookingId, amountCents, status) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Payment id must be a non-empty string.');
    }
    if (typeof bookingId !== 'string' || bookingId.trim() === '') {
      throw new ValidationError('Payment booking id must be a non-empty string.');
    }
    if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
      throw new ValidationError('Payment amount must be a non-negative integer number of cents.');
    }
    if (!Object.values(PaymentStatus).includes(status)) {
      throw new ValidationError('Payment status must be APPROVED or DECLINED.');
    }

    this.id = id.trim();
    this.bookingId = bookingId.trim();
    this.amountCents = amountCents;
    this.status = status;
  }
}

module.exports = { Payment };
