const { randomUUID } = require('node:crypto');
const { PaymentMethod, PaymentStatus } = require('../domain/enums');
const { Payment } = require('../domain/payment');
const { ValidationError } = require('../domain/errors');

class PaymentProcessor {
  process() {
    throw new Error('PaymentProcessor.process must be implemented');
  }
}

class MockPaymentProcessor extends PaymentProcessor {
  constructor({ shouldSucceed = () => true, clock = () => new Date(), idGenerator = randomUUID } = {}) {
    super();
    if (typeof shouldSucceed !== 'function' || typeof clock !== 'function' || typeof idGenerator !== 'function') {
      throw new ValidationError('Payment processor dependencies must be functions');
    }
    this.shouldSucceed = shouldSucceed;
    this.clock = clock;
    this.idGenerator = idGenerator;
  }

  process(amountCents, method) {
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      throw new ValidationError('Payment amount must be a positive integer number of cents');
    }
    if (!Object.values(PaymentMethod).includes(method)) {
      throw new ValidationError(`Unsupported payment method: ${method}`);
    }

    return new Payment({
      id: this.idGenerator(),
      amountCents,
      method,
      status: this.shouldSucceed({ amountCents, method })
        ? PaymentStatus.SUCCESS
        : PaymentStatus.FAILED,
      createdAt: this.clock(),
    });
  }
}

module.exports = { MockPaymentProcessor, PaymentProcessor };
