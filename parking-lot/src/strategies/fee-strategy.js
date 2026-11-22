const { VehicleType } = require('../domain/enums');
const { ValidationError } = require('../domain/errors');

const defaultHourlyRatesCents = Object.freeze({
  [VehicleType.MOTORCYCLE]: 200,
  [VehicleType.CAR]: 500,
  [VehicleType.TRUCK]: 1000,
});

class FeeStrategy {
  calculateFee() {
    throw new Error('FeeStrategy.calculateFee must be implemented');
  }
}

class HourlyFeeStrategy extends FeeStrategy {
  constructor({ hourlyRatesCents = defaultHourlyRatesCents, graceMinutes = 0 } = {}) {
    super();
    if (!Number.isSafeInteger(graceMinutes) || graceMinutes < 0) {
      throw new ValidationError('Grace period must be a non-negative integer number of minutes');
    }
    for (const type of Object.values(VehicleType)) {
      const rate = hourlyRatesCents[type];
      if (!Number.isSafeInteger(rate) || rate < 0) {
        throw new ValidationError(`Hourly rate for ${type} must be a non-negative integer number of cents`);
      }
    }

    this.hourlyRatesCents = { ...hourlyRatesCents };
    this.graceMinutes = graceMinutes;
  }

  calculateFee(ticket, exitAt) {
    if (!(exitAt instanceof Date) || Number.isNaN(exitAt.getTime())) {
      throw new ValidationError('Exit time must be a valid Date');
    }
    const durationMs = exitAt.getTime() - ticket.issuedAt.getTime();
    if (durationMs < 0) {
      throw new ValidationError('Exit time cannot be earlier than ticket issue time');
    }

    const graceMs = this.graceMinutes * 60_000;
    if (durationMs <= graceMs) return 0;

    const billableHours = Math.ceil((durationMs - graceMs) / 3_600_000);
    const feeCents = billableHours * this.hourlyRatesCents[ticket.vehicle.type];
    if (!Number.isSafeInteger(feeCents)) {
      throw new ValidationError('Calculated fee exceeds the supported amount');
    }
    return feeCents;
  }
}

module.exports = { FeeStrategy, HourlyFeeStrategy };
