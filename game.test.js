import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, nextRound, parseEntries, selectCard, shuffle } from './game.js';

test('entries are trimmed, blank lines ignored and duplicates removed case-insensitively', () => {
  assert.deepEqual(parseEntries(' Alex  \n\nSAM\nalex\nSam\n  Jo   Smith \n'), {
    entries: ['Alex', 'SAM', 'Jo Smith'],
    duplicates: 2,
  });
});

test('shuffle returns a new permutation', () => {
  const original = [1, 2, 3, 4];
  const result = shuffle(original, () => 0);
  assert.deepEqual(result, [2, 3, 4, 1]);
  assert.deepEqual(original, [1, 2, 3, 4]);
});

test('enforces question then player and one selection per category', () => {
  const game = createGame(['Q1', 'Q2'], ['A', 'B'], () => 0);
  assert.equal(selectCard(game, 'players', 0), false);
  assert.equal(nextRound(game), false);
  assert.equal(selectCard(game, 'questions', 0), true);
  assert.equal(selectCard(game, 'questions', 1), false);
  assert.equal(selectCard(game, 'players', 0), true);
  assert.equal(game.phase, 'complete');
  assert.equal(selectCard(game, 'players', 1), false);
  assert.equal(game.question.value, 'Q2');
  assert.equal(game.player.value, 'B');
  assert.equal(nextRound(game), true);
  assert.equal(selectCard(game, 'questions', 0), false);
  assert.equal(selectCard(game, 'players', 0), false);
});

for (const [questionCount, playerCount] of [[15, 30], [30, 15], [20, 20], [1, 1]]) {
  test(`ends after the shorter deck: ${questionCount} questions and ${playerCount} players`, () => {
    const questions = Array.from({ length: questionCount }, (_, i) => `Q${i}`);
    const players = Array.from({ length: playerCount }, (_, i) => `P${i}`);
    const game = createGame(questions, players);
    const usedQuestions = new Set();
    const usedPlayers = new Set();
    for (let round = 0; round < Math.min(questionCount, playerCount); round++) {
      assert.equal(selectCard(game, 'questions', round), true);
      assert.equal(selectCard(game, 'players', round), true);
      usedQuestions.add(game.question.value);
      usedPlayers.add(game.player.value);
      if (round < game.totalRounds - 1) assert.equal(nextRound(game), true);
    }
    assert.equal(game.phase, 'finished');
    assert.equal(game.roundsCompleted, Math.min(questionCount, playerCount));
    assert.equal(usedQuestions.size, game.totalRounds);
    assert.equal(usedPlayers.size, game.totalRounds);
    assert.equal(nextRound(game), false);
    assert.equal(selectCard(game, 'questions', game.totalRounds), false);
    assert.equal(selectCard(game, 'players', game.totalRounds), false);
  });
}

test('rejects empty decks and invalid categories or card IDs', () => {
  assert.throws(() => createGame([], ['A']));
  assert.throws(() => createGame(['Q'], []));
  const game = createGame(['Q'], ['A']);
  assert.equal(selectCard(game, 'other', 0), false);
  assert.equal(selectCard(game, 'questions', 10), false);
});
