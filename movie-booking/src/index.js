const {
  BookingStatus,
  PaymentStatus,
  SeatType,
  ShowSeatStatus,
} = require('./domain/constants');
const errors = require('./domain/errors');
const { Booking } = require('./domain/booking');
const { Movie } = require('./domain/movie');
const { Payment } = require('./domain/payment');
const { Screen } = require('./domain/screen');
const { Seat } = require('./domain/seat');
const { Show } = require('./domain/show');
const { ShowSeat } = require('./domain/show-seat');
const { Theater } = require('./domain/theater');
const { InMemoryMovieBookingRepository } = require('./repositories/in-memory-movie-booking-repository');
const { SequentialBookingIdGenerator } = require('./strategies/booking-id-generator');
const { MockPaymentProcessor } = require('./services/payment-processor');
const { MovieBookingService } = require('./services/movie-booking-service');

module.exports = {
  Booking,
  BookingStatus,
  InMemoryMovieBookingRepository,
  MockPaymentProcessor,
  Movie,
  MovieBookingService,
  Payment,
  PaymentStatus,
  Screen,
  Seat,
  SeatType,
  SequentialBookingIdGenerator,
  Show,
  ShowSeat,
  ShowSeatStatus,
  Theater,
  ...errors,
};
