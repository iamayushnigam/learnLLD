const { ValidationError } = require('./errors');
const { Seat } = require('./seat');

class Screen {
  constructor(id, name, seats) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Screen id must be a non-empty string.');
    }
    if (typeof name !== 'string' || name.trim() === '') {
      throw new ValidationError('Screen name must be a non-empty string.');
    }
    if (!Array.isArray(seats) || seats.length === 0 || seats.some((seat) => !(seat instanceof Seat))) {
      throw new ValidationError('A screen must contain at least one Seat.');
    }
    if (new Set(seats.map((seat) => seat.id)).size !== seats.length) {
      throw new ValidationError('Seat ids must be unique within a screen.');
    }

    this.id = id.trim();
    this.name = name.trim();
    this.seats = [...seats];
  }
}

module.exports = { Screen };
