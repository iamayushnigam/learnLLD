const { VehicleType } = require('./enums');
const { ValidationError } = require('./errors');

const validTypes = new Set(Object.values(VehicleType));

class Vehicle {
  constructor(licensePlate, type) {
    if (typeof licensePlate !== 'string' || licensePlate.trim() === '') {
      throw new ValidationError('License plate must be a non-empty string');
    }
    if (!validTypes.has(type)) {
      throw new ValidationError(`Unsupported vehicle type: ${type}`);
    }

    this.licensePlate = licensePlate.trim().toUpperCase();
    this.type = type;
  }
}

class Motorcycle extends Vehicle {
  constructor(licensePlate) {
    super(licensePlate, VehicleType.MOTORCYCLE);
  }
}

class Car extends Vehicle {
  constructor(licensePlate) {
    super(licensePlate, VehicleType.CAR);
  }
}

class Truck extends Vehicle {
  constructor(licensePlate) {
    super(licensePlate, VehicleType.TRUCK);
  }
}

module.exports = { Car, Motorcycle, Truck, Vehicle };
