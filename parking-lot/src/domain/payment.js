const { PaymentMethod, PaymentStatus } = require('./enums');
const { ValidationError } = require('./errors');

class Payment {
  constructor({ id, amountCents, method, status, createdAt }) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Payment id must be a non-empty string');
    }
    if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
      throw new ValidationError('Payment amount must be a non-negative integer number of cents');
    }
    if (!Object.values(PaymentMethod).includes(method)) {
      throw new ValidationError(`Unsupported payment method: ${method}`);
    }
    if (!Object.values(PaymentStatus).includes(status)) {
      throw new ValidationError(`Unsupported payment status: ${status}`);
    }
    if (!(createdAt instanceof Date) || Number.isNaN(createdAt.getTime())) {
      throw new ValidationError('Payment createdAt must be a valid Date');
    }

    this.id = id;
    this.amountCents = amountCents;
    this.method = method;
    this.status = status;
    this.createdAt = new Date(createdAt);
  }
}

module.exports = { Payment };
