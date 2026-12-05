const { Mark } = require('./enums');
const { ValidationError } = require('./errors');

class Player {
  constructor(name, mark) {
    if (typeof name !== 'string' || name.trim() === '') {
      throw new ValidationError('Player name must be a non-empty string');
    }
    if (!Object.values(Mark).includes(mark)) {
      throw new ValidationError('Player mark must be X or O');
    }

    this.name = name.trim();
    this.mark = mark;
  }
}

module.exports = { Player };
