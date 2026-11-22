const VehicleType = Object.freeze({
  MOTORCYCLE: 'MOTORCYCLE',
  CAR: 'CAR',
  TRUCK: 'TRUCK',
});

const SpotType = Object.freeze({
  MOTORCYCLE: 'MOTORCYCLE',
  COMPACT: 'COMPACT',
  LARGE: 'LARGE',
});

const TicketStatus = Object.freeze({
  ACTIVE: 'ACTIVE',
  CLOSED: 'CLOSED',
});

const PaymentStatus = Object.freeze({
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
});

const PaymentMethod = Object.freeze({
  CASH: 'CASH',
  CARD: 'CARD',
  UPI: 'UPI',
});

module.exports = {
  PaymentMethod,
  PaymentStatus,
  SpotType,
  TicketStatus,
  VehicleType,
};
