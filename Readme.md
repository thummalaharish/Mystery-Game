# The Mystery Challenge

A browser-based arcade game for picking a question and a player without repeats.


# Live on
<https://thummalaharish.github.io/Mystery-Game/>

## Run

Requires Node.js. From this directory, run `npm start` and open <http://127.0.0.1:3000>. Run `npm test` for the game-logic tests.

Optionally enter a game title, then enter one player or question per line; blank lines and case-insensitive duplicates are ignored. The game ends after the shorter deck is exhausted. Play Again reshuffles the same entries and keeps the title; New Game clears them.

Music and effects are generated in the browser after the first button interaction. The controls in the header toggle them independently. The fonts use Google Fonts when available and fall back to local fonts otherwise.

On desktop, both decks and the round controls stay on screen. Scroll within a deck to see additional cards.
