class ParkingLotError extends Error {
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

class ValidationError extends ParkingLotError {}
class ParkingFullError extends ParkingLotError {}
class TicketNotFoundError extends ParkingLotError {}
class TicketAlreadyClosedError extends ParkingLotError {}

class PaymentFailedError extends ParkingLotError {
  constructor(payment) {
    super(`Payment ${payment.id} failed`);
    this.payment = payment;
  }
}

module.exports = {
  ParkingFullError,
  ParkingLotError,
  PaymentFailedError,
  TicketAlreadyClosedError,
  TicketNotFoundError,
  ValidationError,
};
