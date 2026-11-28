# Tic Tac Toe LLD in JavaScript

Imagine two friends and a small board with nine squares. One friend is `X`,
the other is `O`. They take turns choosing an empty square. The first friend
to get three marks in a row wins. If all squares fill up first, it is a draw.

This project turns that little game into a small object-oriented design you
can explain in an LLD interview.

## Run it

Requires Node.js 20 or later. No extra packages are needed.

```bash
cd tic-tac-toe
npm test
npm start
```

## Rules for this version

- Two local players play on a 3x3 board.
- Player one is always `X`; player two is always `O`.
- Players take turns.
- A player may only choose an empty square.
- Three matching marks in a row, column, or diagonal wins.
- A full board with no winner is a draw.
- The game rejects moves after it is finished.

We are not adding a computer opponent, online multiplayer, score history, or
save/resume. Ask the interviewer about those before designing them.

## The simple story

1. `Player` remembers a name and a mark (`X` or `O`).
2. `Game` remembers the two players, whose turn it is, the board, and the
   result.
3. `Game.play(row, column)` asks `Board` to place the current player's mark.
4. The board refuses an out-of-range or already-used square.
5. After a successful move, the game checks for a winner, then for a draw.
6. If neither happened, the game changes whose turn it is.

## Class diagram

```mermaid
classDiagram
  class Game {
    -players: Player[]
    -board: Board
    -currentPlayerIndex: number
    +status: GameStatus
    +winner: Player|null
    +currentPlayer: Player
    +play(row, column)
    +getBoard()
  }
  class Player {
    +name: string
    +mark: X or O
  }
  class Board {
    -cells: 3x3 grid
    +placeMark(row, column, mark)
    +hasWinner(mark): boolean
    +isFull(): boolean
    +getCells()
  }
  class GameStatus {
    <<enumeration>>
    IN_PROGRESS
    WON
    DRAW
  }
  class InvalidMoveError
  class GameOverError

  Game "1" *-- "1" Board : owns the board
  Game "1" o-- "2" Player : keeps both players
  Game ..> GameStatus : changes game state
  Board ..> InvalidMoveError : rejects bad cells
  Game ..> GameOverError : rejects moves after finish
```

### How to read this drawing

- `Game` is the referee. It decides whose turn it is and when the game ends.
- `Board` is the 3x3 grid. It knows which cells are empty and whether a mark
  has won.
- `Player` is a person and their mark. The game has exactly two players.
- `Game *-- Board` means the game owns its board.
- `Game o-- Player` means the game keeps references to its two players.
- The dotted arrows mean “uses this type” rather than “owns this object”.

The board does not decide whose turn it is. The game does not directly edit
the board's private cells. Each class has one clear job.

## Sequence diagram: one move

Read this from top to bottom. Each arrow is one object asking another object
to do something.

```mermaid
sequenceDiagram
  actor Player
  participant Game
  participant Board

  Player->>Game: play(row, column)
  alt game has already ended
    Game-->>Player: GameOverError
  else game is active
    Game->>Game: get current player's mark
    Game->>Board: placeMark(row, column, mark)
    alt cell is out of bounds or already used
      Board-->>Game: InvalidMoveError
      Game-->>Player: move rejected; turn stays the same
    else cell is empty
      Board-->>Game: move accepted
      Game->>Board: hasWinner(mark)
      Board-->>Game: true or false
      alt player has won
        Game->>Game: set status WON and winner
      else no winner
        Game->>Board: isFull()
        Board-->>Game: true or false
        alt board is full
          Game->>Game: set status DRAW
        else board is not full
          Game->>Game: switch current player
        end
      end
      Game-->>Player: current game result
    end
  end
```

If `placeMark` rejects the move, the call stops there. The board stays the
same, and the turn does not change.

## Who owns which rule?

### `Player`

Stores a non-empty name and a valid mark. It does not choose a square or check
for a win.

### `Board`

Owns the cells. It checks bounds and whether a square is empty. It can answer
“does this mark win?” and “is the board full?” It does not know which player
should move next.

### `Game`

Owns the board and the two players. It controls the turn and the game state.
It coordinates a move in this order:

1. Reject the move if the game is already over.
2. Ask the board to place the current player's mark.
3. Check whether that mark won.
4. If not, check whether the board is full.
5. If neither, switch to the other player.

That order matters: a winning move on the final empty square is a **win**, not
a draw.

## Important state transitions

```text
IN_PROGRESS -- winning move --> WON
IN_PROGRESS -- last square, no winner --> DRAW
IN_PROGRESS -- ordinary move --> IN_PROGRESS (other player's turn)
WON or DRAW -- another move --> rejected
```

The board is only changed after a move passes validation. A rejected move
must not consume the turn.

## Patterns: don't force them

This small game does not need a large collection of design patterns.

- **Encapsulation:** the board's cells are private. All moves go through
  `placeMark()`, which checks the rules.
- **Composition:** a `Game` has one `Board` and two `Player` objects.
- **Single responsibility:** `Board` checks grid rules; `Game` controls
  players and game state.

There is no Strategy pattern in the current code. If we later support
different computer opponents (random, easy, minimax), those move-picking
algorithms could become interchangeable strategies.

There is no need for a Singleton. Two separate games should be able to run at
the same time.

## How to discuss this in an interview

You usually do **not** need to write every file or every validation. First
clarify the requirements, draw the class and sequence diagrams, and then
implement the core move flow.

An interview-sized plan:

1. Ask whether it is 3x3, two-player, local, and whether a computer player is
   needed.
2. State the win/draw rules.
3. Draw `Game`, `Board`, and `Player`; explain who owns turn state.
4. Implement `play()` and the board's win/draw checks.
5. Test a win, draw, occupied cell, out-of-bounds move, and move after game
   over.
6. Mention how AI or an NxN board could be added if asked.

For a fixed 3x3 board, checking for a winner takes constant time: there are
only eight possible winning lines. For an NxN version, a full scan is `O(N²)`;
checking only the row, column, and diagonals touched by the latest move is
`O(N)`.

## Files

- [`src/player.js`](./src/player.js) — player name and mark.
- [`src/board.js`](./src/board.js) — cells, move validation, win/draw checks.
- [`src/game.js`](./src/game.js) — turn order and game lifecycle.
- [`src/demo.js`](./src/demo.js) — a sample game.
- [`test/game.test.js`](./test/game.test.js) — rules and edge-case tests.
