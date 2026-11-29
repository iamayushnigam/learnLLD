const { ValidationError } = require('../domain/errors');
const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CODE_LENGTH = 6;

class SequentialCodeGenerator {
  constructor(startAt = 1) {
    if (!Number.isSafeInteger(startAt) || startAt < 0) {
      throw new ValidationError('Starting code number must be a non-negative integer.');
    }
    this.nextValue = startAt;
  }

  generate() {
    let value = this.nextValue;
    this.nextValue += 1;
    let code = '';

    while (value > 0) {
      code = ALPHABET[value % ALPHABET.length] + code;
      value = Math.floor(value / ALPHABET.length);
    }

    return code.padStart(CODE_LENGTH, ALPHABET[0]);
  }
}

module.exports = { SequentialCodeGenerator };
