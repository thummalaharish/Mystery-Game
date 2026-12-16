import { createGame, nextRound, parseEntries, selectCard } from './game.js';
import { ArcadeAudio } from './audio.js';

const $ = id => document.getElementById(id);
const audio = new ArcadeAudio();
let game = null;
let endingTimer = null;

const screens = ['welcome', 'setup', 'game', 'end'];
function showScreen(name) {
  for (const screen of screens) $(`${screen}-screen`).hidden = screen !== name;
  document.body.classList.toggle('game-active', name === 'game');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function updateDeckScrollHints() {
  for (const category of ['question', 'player']) {
    const deck = $(`${category}-deck`);
    $(`${category}-scroll-hint`).hidden = deck.scrollHeight <= deck.clientHeight;
  }
}

function updateSetup() {
  const people = parseEntries($('people-input').value);
  const questions = parseEntries($('questions-input').value);
  $('people-count').textContent = format(people.entries.length);
  $('questions-count').textContent = format(questions.entries.length);
  $('start-game').disabled = !people.entries.length || !questions.entries.length;
  const duplicates = people.duplicates + questions.duplicates;
  $('setup-feedback').textContent = duplicates ? `${duplicates} duplicate ${duplicates === 1 ? 'entry' : 'entries'} ignored (case-insensitive).` : '';
}

function format(number) {
  return String(number).padStart(2, '0');
}

function startGame() {
  const people = parseEntries($('people-input').value).entries;
  const questions = parseEntries($('questions-input').value).entries;
  if (!people.length || !questions.length) {
    $('setup-feedback').textContent = 'Add at least one player and one question to play.';
    return;
  }
  clearTimeout(endingTimer);
  const title = $('game-title-input').value.trim().replace(/\s+/g, ' ') || 'THE MYSTERY CHALLENGE';
  $('arcade-title').textContent = title;
  document.title = title;
  game = createGame(questions, people);
  showScreen('game');
  renderGame();
}

function renderDeck(category, selectedId) {
  const container = $(category === 'questions' ? 'question-deck' : 'player-deck');
  const selected = category === 'questions' ? game.question : game.player;
  const active = category === 'questions' ? game.phase === 'question' : game.phase === 'player';
  container.replaceChildren();
  for (const card of game[category]) {
    if (card.used && card !== selected) continue;
    const isSelected = card === selected;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `mystery-card ${category === 'questions' ? 'question-card' : 'player-card'}${isSelected ? ' is-revealed' : ''}`;
    button.style.setProperty('--card-hue', `${(card.id * 31) % 70}deg`);
    button.disabled = !active || card.used;
    button.setAttribute('aria-label', isSelected ? `Revealed ${category === 'questions' ? 'question' : 'player'}: ${card.value}` : `Mystery ${category === 'questions' ? 'question' : 'player'} card ${card.id + 1}`);
    const inner = document.createElement('span');
    inner.className = 'card-inner';
    const front = document.createElement('span');
    front.className = 'card-face card-front';
    front.innerHTML = `<span class="card-corner">✦</span><span class="card-mystery">${category === 'questions' ? '?' : '✳'}</span><span class="card-caption">${category === 'questions' ? 'MYSTERY' : 'PLAYER'}</span>`;
    const back = document.createElement('span');
    back.className = 'card-face card-back';
    back.textContent = isSelected ? card.value : '';
    inner.append(front, back);
    button.append(inner);
    button.addEventListener('click', () => chooseCard(category, card.id));
    container.append(button);
    if (isSelected && card.id === selectedId) {
      button.classList.remove('is-revealed');
      requestAnimationFrame(() => requestAnimationFrame(() => button.classList.add('is-revealed')));
    }
  }
}

function renderGame(selectedCategory, selectedId) {
  $('round-number').textContent = format(game.roundsCompleted + (game.phase === 'question' || game.phase === 'player' ? 1 : 0));
  $('round-total').textContent = format(game.totalRounds);
  $('questions-left').textContent = format(game.questions.filter(card => !card.used).length);
  $('players-left').textContent = format(game.players.filter(card => !card.used).length);
  $('question-instruction').textContent = game.question ? 'Question revealed. No going back now!' : 'Choose a card to reveal your question.';
  $('player-instruction').textContent = game.phase === 'question' ? "A question comes first. Then it's someone's time to shine." : game.player ? 'We have our lucky player!' : 'Now choose who gets the spotlight.';
  $('reveal-kicker').textContent = game.question ? 'THE QUESTION IS...' : 'THE STAGE IS YOURS';
  $('reveal-question').textContent = game.question ? game.question.value : 'A little mystery never hurt.';
  $('reveal-player').textContent = game.player ? game.player.value : 'Waiting for a flip ✦';
  $('reveal-player').classList.toggle('has-player', Boolean(game.player));
  const statuses = {
    question: 'PICK A QUESTION CARD TO GET STARTED',
    player: 'QUESTION REVEALED · PICK A PLAYER',
    complete: 'THE STAGE IS YOURS · TAKE IT AWAY!',
    finished: 'FINAL ROUND COMPLETE · NICE PLAYING!',
  };
  $('game-status').textContent = statuses[game.phase];
  $('next-round').hidden = game.phase !== 'complete';
  renderDeck('questions', selectedCategory === 'questions' ? selectedId : null);
  renderDeck('players', selectedCategory === 'players' ? selectedId : null);
  requestAnimationFrame(updateDeckScrollHints);
  if (selectedCategory) {
    const element = $(selectedCategory === 'questions' ? 'reveal-question' : 'reveal-player');
    element.classList.remove('reveal-pop');
    void element.offsetWidth;
    element.classList.add('reveal-pop');
    const panel = document.querySelector('.reveal-content');
    panel.classList.remove('sparkle-burst');
    void panel.offsetWidth;
    panel.classList.add('sparkle-burst');
  }
}

function chooseCard(category, id) {
  if (!selectCard(game, category, id)) return;
  audio.play(category === 'questions' ? 'question' : 'player');
  renderGame(category, id);
  if (game.phase === 'complete') {
    window.setTimeout(() => audio.play('round'), 400);
  } else if (game.phase === 'finished') {
    endingTimer = window.setTimeout(() => {
      audio.play('gameover');
      showEnd();
    }, 1700);
  }
}

function showEnd() {
  $('final-rounds').textContent = format(game.roundsCompleted);
  $('final-questions').textContent = format(game.questions.filter(card => card.used).length);
  $('final-players').textContent = format(game.players.filter(card => card.used).length);
  $('last-round').replaceChildren();
  const label = document.createElement('span');
  label.textContent = 'THE FINAL REVEAL';
  const question = document.createElement('strong');
  question.textContent = game.question.value;
  const player = document.createElement('p');
  player.textContent = game.player.value;
  $('last-round').append(label, question, player);
  const remainingPlayers = game.players.filter(card => !card.used).length;
  const remainingQuestions = game.questions.filter(card => !card.used).length;
  $('remaining-note').textContent = `${remainingQuestions} unused ${remainingQuestions === 1 ? 'question' : 'questions'} · ${remainingPlayers} unused ${remainingPlayers === 1 ? 'player' : 'players'}`;
  showScreen('end');
}

document.addEventListener('click', event => {
  if (!event.target.closest('button')) return;
  void audio.unlock();
  if (!event.target.closest('.mystery-card')) audio.play('click');
});

$('welcome-start').addEventListener('click', () => showScreen('setup'));
window.addEventListener('resize', updateDeckScrollHints);
$('people-input').addEventListener('input', updateSetup);
$('questions-input').addEventListener('input', updateSetup);
$('start-game').addEventListener('click', startGame);
$('next-round').addEventListener('click', () => {
  if (nextRound(game)) renderGame();
});
$('play-again').addEventListener('click', startGame);
$('new-game').addEventListener('click', () => {
  clearTimeout(endingTimer);
  game = null;
  $('game-title-input').value = '';
  $('arcade-title').textContent = 'THE MYSTERY CHALLENGE';
  document.title = 'The Mystery Challenge';
  $('people-input').value = '';
  $('questions-input').value = '';
  updateSetup();
  showScreen('setup');
});
for (const [id, property, label] of [['music-toggle', 'musicOn', 'MUSIC'], ['sound-toggle', 'soundOn', 'SFX']]) {
  $(id).addEventListener('click', () => {
    audio[property] = !audio[property];
    $(id).setAttribute('aria-pressed', String(audio[property]));
    $(id).setAttribute('aria-label', `Turn ${property === 'musicOn' ? 'music' : 'sound effects'} ${audio[property] ? 'off' : 'on'}`);
    $(id).querySelector('.toggle-label').textContent = `${label} ${audio[property] ? 'ON' : 'OFF'}`;
    if (property === 'musicOn') audio.syncMusic();
  });
}
updateSetup();
