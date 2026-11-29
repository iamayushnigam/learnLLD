const { SeatType } = require('./constants');
const { ValidationError } = require('./errors');

class Seat {
  constructor(id, row, number, type = SeatType.STANDARD) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Seat id must be a non-empty string.');
    }
    if (typeof row !== 'string' || row.trim() === '') {
      throw new ValidationError('Seat row must be a non-empty string.');
    }
    if (!Number.isSafeInteger(number) || number <= 0) {
      throw new ValidationError('Seat number must be a positive whole number.');
    }
    if (!Object.values(SeatType).includes(type)) {
      throw new ValidationError(`Unknown seat type: ${type}.`);
    }

    this.id = id.trim();
    this.row = row.trim();
    this.number = number;
    this.type = type;
  }
}

module.exports = { Seat };
