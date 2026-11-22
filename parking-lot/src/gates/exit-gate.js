const { ValidationError } = require('../domain/errors');

class ExitGate {
  constructor(id, parkingLot) {
    if (typeof id !== 'string' || id.trim() === '' || !parkingLot) {
      throw new ValidationError('Exit gate requires an id and parking lot');
    }
    this.id = id.trim();
    this.parkingLot = parkingLot;
  }

  processExit(ticketId, paymentMethod) {
    return this.parkingLot.unpark(ticketId, paymentMethod);
  }
}

module.exports = { ExitGate };
