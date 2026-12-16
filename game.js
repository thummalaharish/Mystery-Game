export function parseEntries(text) {
  const seen = new Set();
  let duplicates = 0;
  const entries = [];
  for (const line of text.split(/\r?\n/)) {
    const value = line.trim().replace(/\s+/g, ' ');
    if (!value) continue;
    const key = value.toLocaleLowerCase();
    if (seen.has(key)) {
      duplicates++;
      continue;
    }
    seen.add(key);
    entries.push(value);
  }
  return { entries, duplicates };
}

export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function createGame(questions, players, random = Math.random) {
  if (!questions.length || !players.length) throw new Error('Both decks need at least one entry.');
  return {
    questions: shuffle(questions, random).map((value, id) => ({ id, value, used: false })),
    players: shuffle(players, random).map((value, id) => ({ id, value, used: false })),
    totalRounds: Math.min(questions.length, players.length),
    roundsCompleted: 0,
    question: null,
    player: null,
    phase: 'question',
  };
}

export function selectCard(game, category, id) {
  if ((category !== 'questions' && category !== 'players') ||
      (category === 'questions' && game.phase !== 'question') ||
      (category === 'players' && game.phase !== 'player')) return false;
  const card = game[category].find(item => item.id === id);
  if (!card || card.used) return false;
  card.used = true;
  if (category === 'questions') {
    game.question = card;
    game.phase = 'player';
  } else {
    game.player = card;
    game.roundsCompleted++;
    game.phase = game.roundsCompleted === game.totalRounds ? 'finished' : 'complete';
  }
  return true;
}

export function nextRound(game) {
  if (game.phase !== 'complete') return false;
  game.question = null;
  game.player = null;
  game.phase = 'question';
  return true;
}
