const { ValidationError } = require('./errors');

class Movie {
  constructor(id, title, durationMinutes, language = 'English') {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Movie id must be a non-empty string.');
    }
    if (typeof title !== 'string' || title.trim() === '') {
      throw new ValidationError('Movie title must be a non-empty string.');
    }
    if (!Number.isSafeInteger(durationMinutes) || durationMinutes <= 0) {
      throw new ValidationError('Movie duration must be a positive whole number of minutes.');
    }
    if (typeof language !== 'string' || language.trim() === '') {
      throw new ValidationError('Movie language must be a non-empty string.');
    }

    this.id = id.trim();
    this.title = title.trim();
    this.durationMinutes = durationMinutes;
    this.language = language.trim();
  }
}

module.exports = { Movie };
