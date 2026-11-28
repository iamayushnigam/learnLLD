const { GameStatus, MARKS } = require('./constants');
const { GameOverError, ValidationError } = require('./errors');
const { Board } = require('./board');
const { Player } = require('./player');

class Game {
  #players;
  #board = new Board();
  #currentPlayerIndex = 0;

  constructor(playerX, playerO) {
    if (!(playerX instanceof Player) || !(playerO instanceof Player)) {
      throw new ValidationError('Game requires two Player instances');
    }
    if (playerX.mark !== MARKS.X || playerO.mark !== MARKS.O) {
      throw new ValidationError('First player must use X and second player must use O');
    }

    this.#players = [playerX, playerO];
    this.status = GameStatus.IN_PROGRESS;
    this.winner = null;
  }

  get currentPlayer() {
    return this.#players[this.#currentPlayerIndex];
  }

  getBoard() {
    return this.#board.getCells();
  }

  play(row, column) {
    if (this.status !== GameStatus.IN_PROGRESS) {
      throw new GameOverError('This game has already finished');
    }

    const player = this.currentPlayer;
    this.#board.placeMark(row, column, player.mark);

    if (this.#board.hasWinner(player.mark)) {
      this.status = GameStatus.WON;
      this.winner = player;
    } else if (this.#board.isFull()) {
      this.status = GameStatus.DRAW;
    } else {
      this.#currentPlayerIndex = 1 - this.#currentPlayerIndex;
    }

    return {
      status: this.status,
      winner: this.winner,
    };
  }

  toString() {
    return this.#board.toString();
  }
}

module.exports = { Game };
