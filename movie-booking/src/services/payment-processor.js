const { PaymentStatus } = require('../domain/constants');
const { Payment } = require('../domain/payment');
const { ValidationError } = require('../domain/errors');

class MockPaymentProcessor {
  constructor(options = {}) {
    this.shouldApprove = options.shouldApprove === undefined
      ? () => true
      : options.shouldApprove;
    this.nextPaymentId = 1;
    this.idGenerator = options.idGenerator === undefined
      ? () => `PAY-${this.nextPaymentId++}`
      : options.idGenerator;

    if (typeof this.shouldApprove !== 'function' || typeof this.idGenerator !== 'function') {
      throw new ValidationError('Payment processor dependencies must be functions.');
    }
  }

  charge(bookingId, amountCents) {
    const approved = this.shouldApprove(bookingId, amountCents);
    return new Payment(
      this.idGenerator(),
      bookingId,
      amountCents,
      approved ? PaymentStatus.APPROVED : PaymentStatus.DECLINED,
    );
  }
}

module.exports = { MockPaymentProcessor };
