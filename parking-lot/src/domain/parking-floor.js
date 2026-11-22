const { ParkingSpot } = require('./parking-spot');
const { ValidationError } = require('./errors');

class ParkingFloor {
  #spots;

  constructor(id, spots = []) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Floor id must be a non-empty string');
    }
    if (!Array.isArray(spots) || spots.some((spot) => !(spot instanceof ParkingSpot))) {
      throw new ValidationError('Floor spots must be an array of ParkingSpot instances');
    }
    if (spots.some((spot) => spot.floorId !== id)) {
      throw new ValidationError(`Every spot must belong to floor ${id}`);
    }
    if (new Set(spots.map((spot) => spot.id)).size !== spots.length) {
      throw new ValidationError(`Spot ids must be unique on floor ${id}`);
    }

    this.id = id.trim();
    this.#spots = [...spots];
  }

  getSpots() {
    return [...this.#spots];
  }

  getAvailability() {
    const available = this.#spots.filter((spot) => spot.isAvailable).length;
    return {
      floorId: this.id,
      total: this.#spots.length,
      available,
      occupied: this.#spots.length - available,
    };
  }
}

module.exports = { ParkingFloor };
