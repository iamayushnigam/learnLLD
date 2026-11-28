const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  Game,
  GameOverError,
  GameStatus,
  InvalidMoveError,
  Player,
  ValidationError,
} = require('../src');

function createGame() {
  return new Game(new Player('Asha', 'X'), new Player('Ravi', 'O'));
}

test('starts with X and alternates players after a valid move', () => {
  const game = createGame();

  assert.equal(game.currentPlayer.name, 'Asha');
  game.play(0, 0);
  assert.equal(game.currentPlayer.name, 'Ravi');
  assert.equal(game.getBoard()[0][0], 'X');
});

test('rejects invalid and occupied cells without changing the turn', () => {
  const game = createGame();
  game.play(0, 0);

  assert.throws(() => game.play(0, 0), InvalidMoveError);
  assert.throws(() => game.play(-1, 0), InvalidMoveError);
  assert.equal(game.currentPlayer.name, 'Ravi');
});

test('declares a winner when a player completes a row', () => {
  const game = createGame();
  game.play(0, 0);
  game.play(1, 0);
  game.play(0, 1);
  game.play(1, 1);
  const result = game.play(0, 2);

  assert.equal(result.status, GameStatus.WON);
  assert.equal(result.winner.name, 'Asha');
  assert.equal(game.winner.mark, 'X');
});

test('declares a winner when a player completes a diagonal', () => {
  const game = createGame();
  game.play(0, 0);
  game.play(0, 1);
  game.play(1, 1);
  game.play(0, 2);
  const result = game.play(2, 2);

  assert.equal(result.status, GameStatus.WON);
  assert.equal(result.winner.mark, 'X');
});

test('declares a draw when the board is full and nobody wins', () => {
  const game = createGame();
  const moves = [
    [0, 0], [0, 1], [0, 2],
    [1, 1], [1, 0], [1, 2],
    [2, 1], [2, 0], [2, 2],
  ];

  for (const [row, column] of moves) {
    game.play(row, column);
  }

  assert.equal(game.status, GameStatus.DRAW);
  assert.equal(game.winner, null);
});

test('does not allow moves after the game is over', () => {
  const game = createGame();
  game.play(0, 0);
  game.play(1, 0);
  game.play(0, 1);
  game.play(1, 1);
  game.play(0, 2);

  assert.throws(() => game.play(2, 2), GameOverError);
});

test('requires one X player and one O player', () => {
  assert.throws(
    () => new Game(new Player('Asha', 'X'), new Player('Ravi', 'X')),
    ValidationError,
  );
});
