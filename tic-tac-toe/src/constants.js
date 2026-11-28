const BOARD_SIZE = 3;

const MARKS = Object.freeze({
  X: 'X',
  O: 'O',
});

const GameStatus = Object.freeze({
  IN_PROGRESS: 'IN_PROGRESS',
  WON: 'WON',
  DRAW: 'DRAW',
});

module.exports = { BOARD_SIZE, GameStatus, MARKS };
