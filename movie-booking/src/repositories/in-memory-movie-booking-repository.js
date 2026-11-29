const {
  MovieNotFoundError,
  ShowScheduleConflictError,
  ValidationError,
} = require('../domain/errors');
const { Booking } = require('../domain/booking');
const { Movie } = require('../domain/movie');
const { Show } = require('../domain/show');
const { Theater } = require('../domain/theater');

class InMemoryMovieBookingRepository {
  #movies = new Map();
  #theaters = new Map();
  #shows = new Map();
  #bookings = new Map();
  #screensById = new Map();

  saveMovie(movie) {
    if (!(movie instanceof Movie)) {
      throw new ValidationError('A Movie instance is required.');
    }
    if (this.#movies.has(movie.id)) {
      throw new ValidationError(`Movie ${movie.id} already exists.`);
    }
    this.#movies.set(movie.id, movie);
    return movie;
  }

  findMovieById(movieId) {
    return this.#movies.get(movieId) || null;
  }

  listMovies() {
    return [...this.#movies.values()];
  }

  saveTheater(theater) {
    if (!(theater instanceof Theater)) {
      throw new ValidationError('A Theater instance is required.');
    }
    if (this.#theaters.has(theater.id)) {
      throw new ValidationError(`Theater ${theater.id} already exists.`);
    }
    if (theater.screens.some((screen) => this.#screensById.has(screen.id))) {
      throw new ValidationError('Screen ids must be unique across theaters.');
    }

    this.#theaters.set(theater.id, theater);
    for (const screen of theater.screens) {
      this.#screensById.set(screen.id, screen);
    }
    return theater;
  }

  findTheaterById(theaterId) {
    return this.#theaters.get(theaterId) || null;
  }

  saveShow(show) {
    if (!(show instanceof Show)) {
      throw new ValidationError('A Show instance is required.');
    }
    if (!this.#movies.has(show.movieId)) {
      throw new MovieNotFoundError(`Movie ${show.movieId} was not found.`);
    }
    const screen = this.#screensById.get(show.screenId);
    if (!screen) {
      throw new ValidationError(`Screen ${show.screenId} was not found in a theater.`);
    }
    const expectedSeats = screen.seats
      .map((seat) => `${seat.id}:${seat.type}`)
      .sort();
    const showSeats = show.getSeatDefinitions()
      .map((seat) => `${seat.seatId}:${seat.type}`)
      .sort();
    if (
      expectedSeats.length !== showSeats.length ||
      expectedSeats.some((seat, index) => seat !== showSeats[index])
    ) {
      throw new ValidationError(`Show ${show.id} does not match screen ${show.screenId}.`);
    }
    if (this.#shows.has(show.id)) {
      throw new ValidationError(`Show ${show.id} already exists.`);
    }

    for (const existing of this.#shows.values()) {
      const overlaps = show.startsAt < existing.endsAt && existing.startsAt < show.endsAt;
      if (existing.screenId === show.screenId && overlaps) {
        throw new ShowScheduleConflictError(
          `Show ${show.id} overlaps show ${existing.id} on screen ${show.screenId}.`,
        );
      }
    }

    this.#shows.set(show.id, show);
    return show;
  }

  findShowById(showId) {
    return this.#shows.get(showId) || null;
  }

  listShowsForMovie(movieId) {
    return [...this.#shows.values()]
      .filter((show) => show.movieId === movieId)
      .sort((first, second) => first.startsAt - second.startsAt);
  }

  saveBooking(booking) {
    if (!(booking instanceof Booking)) {
      throw new ValidationError('A Booking instance is required.');
    }
    const existing = this.#bookings.get(booking.id);
    if (existing && existing !== booking) {
      throw new ValidationError(`Booking ${booking.id} already exists.`);
    }
    this.#bookings.set(booking.id, booking);
    return booking;
  }

  findBookingById(bookingId) {
    return this.#bookings.get(bookingId) || null;
  }
}

module.exports = { InMemoryMovieBookingRepository };
