const {
  PaymentMethod,
  PaymentStatus,
  SpotType,
  TicketStatus,
  VehicleType,
} = require('./domain/enums');
const {
  ParkingFullError,
  ParkingLotError,
  PaymentFailedError,
  TicketAlreadyClosedError,
  TicketNotFoundError,
  ValidationError,
} = require('./domain/errors');
const { ParkingFloor } = require('./domain/parking-floor');
const { ParkingSpot } = require('./domain/parking-spot');
const { Payment } = require('./domain/payment');
const { Ticket } = require('./domain/ticket');
const { Car, Motorcycle, Truck, Vehicle } = require('./domain/vehicle');
const { ParkingLot } = require('./parking-lot');
const { HourlyFeeStrategy } = require('./strategies/fee-strategy');
const { BestFitSpotAllocationStrategy } = require('./strategies/spot-allocation-strategy');
const { MockPaymentProcessor } = require('./services/payment-processor');

module.exports = {
  BestFitSpotAllocationStrategy,
  Car,
  HourlyFeeStrategy,
  MockPaymentProcessor,
  Motorcycle,
  ParkingFloor,
  ParkingFullError,
  ParkingLot,
  ParkingLotError,
  ParkingSpot,
  Payment,
  PaymentFailedError,
  PaymentMethod,
  PaymentStatus,
  SpotType,
  Ticket,
  TicketAlreadyClosedError,
  TicketNotFoundError,
  TicketStatus,
  Truck,
  ValidationError,
  Vehicle,
  VehicleType,
};
