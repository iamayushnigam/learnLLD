const { Game, Player } = require('./index');

const game = new Game(
  new Player('Asha', 'X'),
  new Player('Ravi', 'O'),
);

const moves = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [0, 2],
];

for (const [row, column] of moves) {
  const player = game.currentPlayer;
  game.play(row, column);
  console.log(`${player.name} (${player.mark}) played row ${row}, column ${column}`);
  console.log(game.toString());
  console.log();

  if (game.winner) {
    console.log(`${game.winner.name} wins!`);
    break;
  }
}
