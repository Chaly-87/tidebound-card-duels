// main.js — Tidebound game flow: match and round state, dealing, turn
// order, the Keeper's replies, keyboard + mouse input, and the ?shot=
// states the screenshots are taken from (same render path as live play).

import { SUITS, buildDeck, makeRng, shuffled, sortHand, cardLabel } from './deck.js';
import { HAND_SIZE, legalPlays, trickWinner, scoreTrick, matchWinner } from './rules.js';
import { keeperPlay } from './ai.js';
import * as sfx from './audio.js';
import { el, renderHand, renderTrick, renderScores, setMessage, showScreen, renderEnd } from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed);

const state = {
  scores: { you: 0, keeper: 0 },
  tricksWon: { you: 0, keeper: 0 },
  streaks: { you: 0, keeper: 0 },
  round: 0,
  trickIndex: 0,
  trumpSuit: 'wave',
  hands: { you: [], keeper: [] },
  trick: [],           // [{ side, card }] in play order
  leader: 'you',
  turn: 'you',
  selectedId: null,
  busy: false,
  over: false,
};

function removeFromHand(side, card) {
  state.hands[side] = state.hands[side].filter((c) => c.id !== card.id);
}

function startRound() {
  state.round += 1;
  state.trumpSuit = SUITS[(state.round - 1) % SUITS.length].key;
  const deck = shuffled(buildDeck(), rng);
  state.hands.you = sortHand(deck.slice(0, HAND_SIZE));
  state.hands.keeper = sortHand(deck.slice(HAND_SIZE, HAND_SIZE * 2));
  state.tricksWon = { you: 0, keeper: 0 };
  state.streaks = { you: 0, keeper: 0 };
  state.trickIndex = 0;
  state.trick = [];
  state.leader = state.round % 2 === 1 ? 'you' : 'keeper';
  state.turn = state.leader;
  state.selectedId = null;
  sfx.soundDeal();
  setMessage(state.leader === 'you'
    ? 'Your lead. Pick a card — the Keeper’s hand is face up: read it.'
    : 'The Keeper leads. Watch what it probes with.');
  paint();
  if (state.turn === 'keeper') setTimeout(keeperTurn, 650);
}

function paint() {
  renderScores(state);
  renderTrick(el('trick'), state.trick, state.trumpSuit);
  const led = state.trick[0]?.card || null;
  const legal = state.turn === 'you' && !state.busy && !state.over
    ? legalPlays(state.hands.you, led) : [];
  renderHand(el('hand-keeper'), state.hands.keeper, { small: true });
  renderHand(el('hand-you'), state.hands.you, {
    playableIds: legal.map((c) => c.id),
    dimIds: state.turn === 'you' && !state.busy
      ? state.hands.you.filter((c) => !legal.some((l) => l.id === c.id)).map((c) => c.id)
      : [],
    selectedId: state.selectedId,
    onPick: pickCard,
  });
}

function pickCard(card) {
  if (state.turn !== 'you' || state.busy || state.over) return;
  const led = state.trick[0]?.card || null;
  if (!legalPlays(state.hands.you, led).some((c) => c.id === card.id)) {
    setMessage(`You must follow ${led ? 'the led suit' : 'suit'} — that card cannot play now.`, 'warn');
    return;
  }
  state.selectedId = card.id;
  paint();
  playCard('you', card);
}

function playCard(side, card) {
  removeFromHand(side, card);
  state.trick.push({ side, card });
  state.selectedId = null;
  sfx.soundPlay();
  paint();
  if (state.trick.length === 2) {
    state.busy = true;
    setTimeout(resolveTrick, 780);
  } else if (side === 'you') {
    state.turn = 'keeper';
    setTimeout(keeperTurn, 620);
  } else {
    state.turn = 'you';
    setMessage(`Keeper led the ${cardLabel(card)}. Beat it or duck it — your call.`);
    paint();
  }
}

function keeperTurn() {
  if (state.over) return;
  const led = state.trick[0]?.card || null;
  const card = keeperPlay(state.hands.keeper, led, state.trumpSuit, state.trickIndex, HAND_SIZE);
  playCard('keeper', card);
}

function resolveTrick() {
  const winner = trickWinner(state.trick, state.trumpSuit);
  const winningCard = state.trick.find((p) => p.side === winner).card;
  const isLast = state.trickIndex === HAND_SIZE - 1;
  const scored = scoreTrick(winner, winningCard, isLast, state.streaks);
  state.streaks = scored.streaks;
  state.scores[winner] += scored.points;
  state.tricksWon[winner] += 1;
  if (scored.events.some((e) => e.startsWith('Surge'))) sfx.soundSurge();
  else if (winner === 'you') sfx.soundTrickWon(); else sfx.soundTrickLost();
  const extra = scored.events.length ? ` (${scored.events.join(', ')})` : '';
  setMessage(winner === 'you'
    ? `Your ${cardLabel(winningCard)} takes the trick: +${scored.points}${extra}.`
    : `Keeper’s ${cardLabel(winningCard)} takes it: +${scored.points}${extra}.`,
    winner === 'you' ? 'good' : 'bad');
  state.trick = [];
  state.trickIndex += 1;
  state.busy = false;
  paint();
  if (state.trickIndex >= HAND_SIZE) return endRound();
  state.leader = winner;
  state.turn = winner;
  paint();
  if (winner === 'keeper') setTimeout(keeperTurn, 700);
}

function endRound() {
  const winner = matchWinner(state.scores);
  if (winner) return endMatch(winner);
  setMessage(`Round ${state.round} done — You ${state.scores.you} · Keeper ${state.scores.keeper}. First to 21.`, 'good');
  setTimeout(startRound, 1600);
}

function endMatch(winner) {
  state.over = true;
  if (winner === 'you') sfx.soundMatchWin(); else sfx.soundMatchLoss();
  renderEnd(winner, state);
  showScreen('end');
}

function newMatch() {
  state.scores = { you: 0, keeper: 0 };
  state.round = 0;
  state.over = false;
  state.busy = false;
  showScreen('table');
  startRound();
}

// Keyboard: 1..6 pick a card from your hand, Enter plays the selection,
// R restarts from the end screen.
document.addEventListener('keydown', (ev) => {
  if (ev.key >= '1' && ev.key <= '6') {
    const card = state.hands.you[Number(ev.key) - 1];
    if (card) pickCard(card);
  } else if ((ev.key === 'r' || ev.key === 'R') && state.over) newMatch();
  else if (ev.key === 'Enter' && !el('screen-title').classList.contains('hidden')) newMatch();
});

el('btn-start').addEventListener('click', newMatch);
el('btn-again').addEventListener('click', newMatch);
el('btn-new-match').addEventListener('click', newMatch);

// ---- Screenshot states: deterministic boards rendered through paint(). ----
function shotState(kind) {
  document.body.classList.add('shot');
  state.scores = { you: 12, keeper: 9 };
  state.round = 3;
  state.trumpSuit = 'star';
  state.trickIndex = 2;
  state.tricksWon = { you: 2, keeper: 1 };
  state.streaks = { you: 2, keeper: 0 };
  const c = (suit, rank) => ({ suit, rank, id: `${suit}-${rank}` });
  // A readable mid-round board: Keeper led Leaf 9; your Leaf 7 is a Surge
  // that steals the trick and completes a Streak — a real decision, with
  // trump (Star) still in both hands.
  state.hands.you = [c('ember', 10), c('wave', 4), c('leaf', 7), c('leaf', 3), c('star', 8)];
  state.hands.keeper = [c('ember', 6), c('wave', 10), c('wave', 2), c('star', 7), c('star', 4)];
  state.trick = [{ side: 'keeper', card: c('leaf', 9) }];
  state.turn = 'you';
  if (kind === 'win') { state.scores = { you: 24, keeper: 15 }; state.over = true; renderEnd('you', state); showScreen('end'); return; }
  if (kind === 'loss') { state.scores = { you: 14, keeper: 22 }; state.over = true; renderEnd('keeper', state); showScreen('end'); return; }
  showScreen('table');
  setMessage('Keeper led Leaf 9 — your Leaf 7 Surge steals it and completes your Streak. Or save it?', 'good');
  paint();
}

const shot = params.get('shot');
if (shot === 'table' || shot === 'win' || shot === 'loss') shotState(shot);
else showScreen('title');
