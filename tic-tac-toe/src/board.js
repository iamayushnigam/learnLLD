const { BOARD_SIZE, MARKS } = require('./constants');
const { InvalidMoveError, ValidationError } = require('./errors');

class Board {
  #cells = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));

  placeMark(row, column, mark) {
    if (!Number.isInteger(row) || !Number.isInteger(column) ||
        row < 0 || row >= BOARD_SIZE || column < 0 || column >= BOARD_SIZE) {
      throw new InvalidMoveError('Move must be inside the 3x3 board');
    }
    if (!Object.values(MARKS).includes(mark)) {
      throw new ValidationError('Mark must be X or O');
    }
    if (this.#cells[row][column] !== null) {
      throw new InvalidMoveError('That cell is already occupied');
    }

    this.#cells[row][column] = mark;
  }

  hasWinner(mark) {
    for (let index = 0; index < BOARD_SIZE; index += 1) {
      const rowIsFull = this.#cells[index].every((cell) => cell === mark);
      const columnIsFull = this.#cells.every((row) => row[index] === mark);
      if (rowIsFull || columnIsFull) return true;
    }

    const mainDiagonalIsFull = this.#cells.every(
      (row, index) => row[index] === mark,
    );
    const otherDiagonalIsFull = this.#cells.every(
      (row, index) => row[BOARD_SIZE - 1 - index] === mark,
    );

    return mainDiagonalIsFull || otherDiagonalIsFull;
  }

  isFull() {
    return this.#cells.every((row) => row.every((cell) => cell !== null));
  }

  getCells() {
    return this.#cells.map((row) => [...row]);
  }

  toString() {
    return this.#cells
      .map((row) => ` ${row.map((cell) => cell || ' ').join(' | ')} `)
      .join('\n---+---+---\n');
  }
}

module.exports = { Board };
