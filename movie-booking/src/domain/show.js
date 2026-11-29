const { ShowSeat } = require('./show-seat');
const { ValidationError } = require('./errors');
const { Screen } = require('./screen');

class Show {
  #seatsById;

  constructor(id, movieId, screen, startsAt, endsAt, pricesBySeatType) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Show id must be a non-empty string.');
    }
    if (typeof movieId !== 'string' || movieId.trim() === '') {
      throw new ValidationError('Show movie id must be a non-empty string.');
    }
    if (!(screen instanceof Screen)) {
      throw new ValidationError('A show must be created for a Screen instance.');
    }
    if (!(startsAt instanceof Date) || Number.isNaN(startsAt.getTime())) {
      throw new ValidationError('Show start time must be a valid Date.');
    }
    if (!(endsAt instanceof Date) || Number.isNaN(endsAt.getTime()) || endsAt <= startsAt) {
      throw new ValidationError('Show end time must be after its start time.');
    }
    if (!pricesBySeatType || typeof pricesBySeatType !== 'object') {
      throw new ValidationError('Prices by seat type are required.');
    }

    this.id = id.trim();
    this.movieId = movieId.trim();
    this.screenId = screen.id;
    this.startsAt = new Date(startsAt);
    this.endsAt = new Date(endsAt);
    this.#seatsById = new Map();

    for (const seat of screen.seats) {
      const priceCents = pricesBySeatType[seat.type];
      if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
        throw new ValidationError(`A valid price in cents is required for ${seat.type} seats.`);
      }
      if (this.#seatsById.has(seat.id)) {
        throw new ValidationError('Seat ids must be unique in a show.');
      }
      this.#seatsById.set(seat.id, new ShowSeat(seat, priceCents));
    }
  }

  getSeatById(seatId) {
    return this.#seatsById.get(seatId) || null;
  }

  getSeatDefinitions() {
    return [...this.#seatsById.values()].map((seat) => ({
      seatId: seat.seatId,
      type: seat.type,
    }));
  }

  getSeatAvailability(now) {
    return [...this.#seatsById.values()].map((seat) => ({
      seatId: seat.seatId,
      row: seat.row,
      number: seat.number,
      type: seat.type,
      priceCents: seat.priceCents,
      status: seat.getStatus(now),
    }));
  }
}

module.exports = { Show };
