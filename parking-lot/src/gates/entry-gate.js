const { ValidationError } = require('../domain/errors');

class EntryGate {
  constructor(id, parkingLot) {
    if (typeof id !== 'string' || id.trim() === '' || !parkingLot) {
      throw new ValidationError('Entry gate requires an id and parking lot');
    }
    this.id = id.trim();
    this.parkingLot = parkingLot;
  }

  issueTicket(vehicle) {
    return this.parkingLot.park(vehicle);
  }
}

module.exports = { EntryGate };
