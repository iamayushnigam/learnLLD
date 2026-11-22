const { randomUUID } = require('node:crypto');
const { PaymentStatus, TicketStatus } = require('./domain/enums');
const {
  ParkingFullError,
  PaymentFailedError,
  TicketAlreadyClosedError,
  TicketNotFoundError,
  ValidationError,
} = require('./domain/errors');
const { ParkingFloor } = require('./domain/parking-floor');
const { Payment } = require('./domain/payment');
const { Ticket } = require('./domain/ticket');
const { Vehicle } = require('./domain/vehicle');
const { BestFitSpotAllocationStrategy } = require('./strategies/spot-allocation-strategy');
const { HourlyFeeStrategy } = require('./strategies/fee-strategy');
const { MockPaymentProcessor } = require('./services/payment-processor');

class ParkingLot {
  #floors;
  #tickets = new Map();
  #spotsById = new Map();

  constructor({
    name,
    floors,
    spotAllocationStrategy = new BestFitSpotAllocationStrategy(),
    feeStrategy = new HourlyFeeStrategy(),
    paymentProcessor = new MockPaymentProcessor(),
    clock = () => new Date(),
    idGenerator = randomUUID,
  }) {
    if (typeof name !== 'string' || name.trim() === '') {
      throw new ValidationError('Parking lot name must be a non-empty string');
    }
    if (!Array.isArray(floors) || floors.some((floor) => !(floor instanceof ParkingFloor))) {
      throw new ValidationError('Floors must be an array of ParkingFloor instances');
    }
    if (!spotAllocationStrategy || typeof spotAllocationStrategy.findSpot !== 'function') {
      throw new ValidationError('A spot allocation strategy is required');
    }
    if (!feeStrategy || typeof feeStrategy.calculateFee !== 'function') {
      throw new ValidationError('A fee strategy is required');
    }
    if (!paymentProcessor || typeof paymentProcessor.process !== 'function') {
      throw new ValidationError('A payment processor is required');
    }
    if (typeof clock !== 'function' || typeof idGenerator !== 'function') {
      throw new ValidationError('Clock and id generator must be functions');
    }
    if (new Set(floors.map((floor) => floor.id)).size !== floors.length) {
      throw new ValidationError('Floor ids must be unique within a parking lot');
    }

    this.name = name.trim();
    this.#floors = [...floors];
    this.spotAllocationStrategy = spotAllocationStrategy;
    this.feeStrategy = feeStrategy;
    this.paymentProcessor = paymentProcessor;
    this.clock = clock;
    this.idGenerator = idGenerator;

    for (const floor of this.#floors) {
      for (const spot of floor.getSpots()) {
        if (this.#spotsById.has(spot.id)) {
          throw new ValidationError(`Spot id ${spot.id} must be unique within a parking lot`);
        }
        this.#spotsById.set(spot.id, spot);
      }
    }

  }

  get floors() {
    return [...this.#floors];
  }

  park(vehicle) {
    if (!(vehicle instanceof Vehicle)) {
      throw new ValidationError('A Vehicle instance is required');
    }

    const spot = this.spotAllocationStrategy.findSpot(this.#floors, vehicle);
    if (!spot) {
      throw new ParkingFullError(`No available spot for vehicle ${vehicle.licensePlate}`);
    }
    if (this.#spotsById.get(spot.id) !== spot || !spot.isAvailable || !spot.canFit(vehicle)) {
      throw new ValidationError('Spot allocation strategy returned an invalid spot');
    }

    const ticketId = this.idGenerator();
    if (this.#tickets.has(ticketId)) {
      throw new ValidationError(`Ticket id generator produced a duplicate id: ${ticketId}`);
    }
    const ticket = new Ticket({
      id: ticketId,
      vehicle,
      spotId: spot.id,
      floorId: spot.floorId,
      issuedAt: this.clock(),
    });

    spot.park(vehicle);
    this.#tickets.set(ticket.id, ticket);
    return ticket;
  }

  unpark(ticketId, paymentMethod) {
    const ticket = this.#tickets.get(ticketId);
    if (!ticket) {
      throw new TicketNotFoundError(`Ticket ${ticketId} was not found`);
    }
    if (ticket.status !== TicketStatus.ACTIVE) {
      throw new TicketAlreadyClosedError(`Ticket ${ticketId} is already closed`);
    }

    const exitAt = this.clock();
    const feeCents = this.feeStrategy.calculateFee(ticket, exitAt);
    if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
      throw new ValidationError('Fee strategy must return a non-negative integer number of cents');
    }
    let payment = null;

    if (feeCents > 0) {
      payment = this.paymentProcessor.process(feeCents, paymentMethod);
      if (!(payment instanceof Payment) || payment.amountCents !== feeCents) {
        throw new ValidationError('Payment processor returned an invalid payment');
      }
      ticket.addPayment(payment);
      if (payment.status !== PaymentStatus.SUCCESS) {
        throw new PaymentFailedError(payment);
      }
    }

    const spot = this.#spotsById.get(ticket.spotId);
    if (!spot) {
      throw new ValidationError(`Ticket ${ticketId} references an unknown spot`);
    }
    spot.release(ticket.vehicle);
    ticket.close(exitAt, feeCents);
    return payment;
  }

  getTicket(ticketId) {
    return this.#tickets.get(ticketId) ?? null;
  }

  getAvailability() {
    const byFloor = this.#floors.map((floor) => floor.getAvailability());
    const total = byFloor.reduce((sum, floor) => sum + floor.total, 0);
    const available = byFloor.reduce((sum, floor) => sum + floor.available, 0);
    return {
      total,
      available,
      occupied: total - available,
      byFloor,
    };
  }
}

module.exports = { ParkingLot };
