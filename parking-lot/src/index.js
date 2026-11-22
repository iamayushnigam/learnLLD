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
const { EntryGate } = require('./gates/entry-gate');
const { ExitGate } = require('./gates/exit-gate');
const { ParkingLot } = require('./parking-lot');
const { FeeStrategy, HourlyFeeStrategy } = require('./strategies/fee-strategy');
const {
  BestFitSpotAllocationStrategy,
  SpotAllocationStrategy,
} = require('./strategies/spot-allocation-strategy');
const { MockPaymentProcessor, PaymentProcessor } = require('./services/payment-processor');

module.exports = {
  BestFitSpotAllocationStrategy,
  Car,
  EntryGate,
  ExitGate,
  FeeStrategy,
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
  PaymentProcessor,
  PaymentStatus,
  SpotAllocationStrategy,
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
