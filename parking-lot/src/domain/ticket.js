const { TicketStatus } = require('./enums');
const { TicketAlreadyClosedError, ValidationError } = require('./errors');

class Ticket {
  #payments = [];

  constructor({ id, vehicle, spotId, floorId, issuedAt }) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Ticket id must be a non-empty string');
    }
    if (!vehicle || typeof vehicle.licensePlate !== 'string' || !vehicle.type) {
      throw new ValidationError('Ticket requires a valid vehicle');
    }
    if (typeof spotId !== 'string' || typeof floorId !== 'string') {
      throw new ValidationError('Ticket requires spot and floor ids');
    }
    if (!(issuedAt instanceof Date) || Number.isNaN(issuedAt.getTime())) {
      throw new ValidationError('Ticket issuedAt must be a valid Date');
    }

    this.id = id;
    this.vehicle = vehicle;
    this.spotId = spotId;
    this.floorId = floorId;
    this.issuedAt = new Date(issuedAt);
    this.status = TicketStatus.ACTIVE;
    this.closedAt = null;
    this.totalFeeCents = null;
  }

  get payments() {
    return [...this.#payments];
  }

  addPayment(payment) {
    this.#payments.push(payment);
  }

  close(exitAt, feeCents) {
    if (this.status !== TicketStatus.ACTIVE) {
      throw new TicketAlreadyClosedError(`Ticket ${this.id} is already closed`);
    }
    if (!(exitAt instanceof Date) || Number.isNaN(exitAt.getTime())) {
      throw new ValidationError('Ticket exitAt must be a valid Date');
    }
    if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
      throw new ValidationError('Ticket fee must be a non-negative integer number of cents');
    }

    this.closedAt = new Date(exitAt);
    this.totalFeeCents = feeCents;
    this.status = TicketStatus.CLOSED;
  }
}

module.exports = { Ticket };
