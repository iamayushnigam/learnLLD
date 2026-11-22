const { SpotType, VehicleType } = require('./enums');
const { ValidationError } = require('./errors');

const fitByVehicleType = Object.freeze({
  [VehicleType.MOTORCYCLE]: [SpotType.MOTORCYCLE, SpotType.COMPACT, SpotType.LARGE],
  [VehicleType.CAR]: [SpotType.COMPACT, SpotType.LARGE],
  [VehicleType.TRUCK]: [SpotType.LARGE],
});

class ParkingSpot {
  #currentVehicle = null;

  constructor(id, type, floorId) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Spot id must be a non-empty string');
    }
    if (!Object.values(SpotType).includes(type)) {
      throw new ValidationError(`Unsupported spot type: ${type}`);
    }
    if (typeof floorId !== 'string' || floorId.trim() === '') {
      throw new ValidationError('Floor id must be a non-empty string');
    }

    this.id = id.trim();
    this.type = type;
    this.floorId = floorId.trim();
  }

  get isAvailable() {
    return this.#currentVehicle === null;
  }

  get currentVehicle() {
    return this.#currentVehicle;
  }

  canFit(vehicle) {
    return Boolean(vehicle && fitByVehicleType[vehicle.type]?.includes(this.type));
  }

  park(vehicle) {
    if (!this.canFit(vehicle)) {
      throw new ValidationError(`Spot ${this.id} cannot fit this vehicle`);
    }
    if (!this.isAvailable) {
      throw new ValidationError(`Spot ${this.id} is already occupied`);
    }
    this.#currentVehicle = vehicle;
  }

  release(vehicle) {
    if (this.#currentVehicle !== vehicle) {
      throw new ValidationError(`Vehicle does not occupy spot ${this.id}`);
    }
    this.#currentVehicle = null;
  }
}

module.exports = { ParkingSpot };
