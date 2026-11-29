const {
  InMemoryMovieBookingRepository,
  MockPaymentProcessor,
  Movie,
  MovieBookingService,
  Screen,
  Seat,
  SeatType,
  SequentialBookingIdGenerator,
  Show,
  Theater,
} = require('./');

const repository = new InMemoryMovieBookingRepository();
const screen = new Screen('SCREEN-1', 'Screen 1', [
  new Seat('A1', 'A', 1, SeatType.STANDARD),
  new Seat('A2', 'A', 2, SeatType.STANDARD),
  new Seat('B1', 'B', 1, SeatType.PREMIUM),
]);
const theater = new Theater('THEATER-1', 'Central Cinema', '123 Main Street', [screen]);
const movie = new Movie('MOVIE-1', 'The Sample Adventure', 120, 'English');
const show = new Show(
  'SHOW-1',
  movie.id,
  screen,
  new Date('2026-12-01T18:00:00.000Z'),
  new Date('2026-12-01T20:00:00.000Z'),
  { [SeatType.STANDARD]: 1200, [SeatType.PREMIUM]: 1800 },
);

repository.saveMovie(movie);
repository.saveTheater(theater);
repository.saveShow(show);

const bookingService = new MovieBookingService({
  repository,
  paymentProcessor: new MockPaymentProcessor(),
  bookingIdGenerator: new SequentialBookingIdGenerator(),
});

const booking = bookingService.holdSeats(show.id, 'CUSTOMER-1', ['A1', 'B1']);
console.log('Seats held:', booking.seatIds);
console.log('Total:', `$${(booking.amountCents / 100).toFixed(2)}`);
console.log('Confirmed booking:', bookingService.confirmBooking(booking.id));
console.log('Remaining seats:', bookingService.getShowAvailability(show.id));
