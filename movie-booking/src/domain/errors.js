class MovieBookingError extends Error {
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

class ValidationError extends MovieBookingError {}
class MovieNotFoundError extends MovieBookingError {}
class ShowNotFoundError extends MovieBookingError {}
class SeatNotFoundError extends MovieBookingError {}
class SeatUnavailableError extends MovieBookingError {}
class SeatHoldExpiredError extends MovieBookingError {}
class BookingNotFoundError extends MovieBookingError {}
class BookingExpiredError extends MovieBookingError {}
class InvalidBookingStateError extends MovieBookingError {}
class ShowScheduleConflictError extends MovieBookingError {}

class PaymentFailedError extends MovieBookingError {
  constructor(payment) {
    super(`Payment ${payment.id} was declined`);
    this.payment = payment;
  }
}

module.exports = {
  BookingExpiredError,
  BookingNotFoundError,
  InvalidBookingStateError,
  MovieBookingError,
  MovieNotFoundError,
  PaymentFailedError,
  SeatHoldExpiredError,
  SeatNotFoundError,
  SeatUnavailableError,
  ShowNotFoundError,
  ShowScheduleConflictError,
  ValidationError,
};
