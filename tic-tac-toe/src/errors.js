class GameError extends Error {
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

class ValidationError extends GameError {}
class InvalidMoveError extends GameError {}
class GameOverError extends GameError {}

module.exports = { GameOverError, InvalidMoveError, ValidationError };
