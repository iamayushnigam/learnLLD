const { ValidationError } = require('./errors');
const { Screen } = require('./screen');

class Theater {
  constructor(id, name, address, screens) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('Theater id must be a non-empty string.');
    }
    if (typeof name !== 'string' || name.trim() === '') {
      throw new ValidationError('Theater name must be a non-empty string.');
    }
    if (typeof address !== 'string' || address.trim() === '') {
      throw new ValidationError('Theater address must be a non-empty string.');
    }
    if (
      !Array.isArray(screens) ||
      screens.length === 0 ||
      screens.some((screen) => !(screen instanceof Screen))
    ) {
      throw new ValidationError('A theater must contain at least one Screen.');
    }
    if (new Set(screens.map((screen) => screen.id)).size !== screens.length) {
      throw new ValidationError('Screen ids must be unique within a theater.');
    }

    this.id = id.trim();
    this.name = name.trim();
    this.address = address.trim();
    this.screens = [...screens];
  }
}

module.exports = { Theater };
