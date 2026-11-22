const { SpotType, VehicleType } = require('../domain/enums');
const { ValidationError } = require('../domain/errors');

const spotPreference = Object.freeze({
  [VehicleType.MOTORCYCLE]: [SpotType.MOTORCYCLE, SpotType.COMPACT, SpotType.LARGE],
  [VehicleType.CAR]: [SpotType.COMPACT, SpotType.LARGE],
  [VehicleType.TRUCK]: [SpotType.LARGE],
});

class SpotAllocationStrategy {
  findSpot() {
    throw new Error('SpotAllocationStrategy.findSpot must be implemented');
  }
}

class BestFitSpotAllocationStrategy extends SpotAllocationStrategy {
  findSpot(floors, vehicle) {
    const preference = spotPreference[vehicle?.type];
    if (!preference) {
      throw new ValidationError('Cannot allocate a spot for an unsupported vehicle');
    }

    for (const preferredType of preference) {
      for (const floor of floors) {
        const spot = floor
          .getSpots()
          .find((candidate) => candidate.type === preferredType && candidate.isAvailable);
        if (spot) return spot;
      }
    }

    return null;
  }
}

module.exports = { BestFitSpotAllocationStrategy, SpotAllocationStrategy };
