// run-tests.mjs — Tidebound automated tests: deck integrity, trick rules,
// scoring (Surge / Streak / last trick), match end, Keeper legality across
// 500 simulated matches, and determinism of seeded deals.
// Run: node test/run-tests.mjs

import { SUITS, buildDeck, makeRng, shuffled, sortHand } from '../game/src/deck.js';
import { HAND_SIZE, legalPlays, isLegal, trickWinner, scoreTrick, matchWinner } from '../game/src/rules.js';
import { keeperPlay } from '../game/src/ai.js';

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; } else { failed++; console.error(`FAIL: ${name}`); }
}
const card = (suit, rank) => ({ suit, rank, id: `${suit}-${rank}` });

// Deck: 36 unique cards, 4 suits x ranks 2..10.
const deck = buildDeck();
check('deck has 36 cards', deck.length === 36);
check('deck ids unique', new Set(deck.map((c) => c.id)).size === 36);
check('four suits', SUITS.length === 4);

// Seeded shuffle is deterministic and a permutation.
const a = shuffled(deck, makeRng(42)).map((c) => c.id).join(',');
const b = shuffled(deck, makeRng(42)).map((c) => c.id).join(',');
check('shuffle deterministic', a === b);
check('shuffle is permutation', new Set(a.split(',')).size === 36);

// Follow-suit legality.
const hand = [card('wave', 3), card('ember', 9), card('wave', 10)];
check('must follow led suit', legalPlays(hand, card('wave', 5)).length === 2);
check('void in suit may play anything', legalPlays(hand, card('star', 5)).length === 3);
check('isLegal rejects off-suit while holding suit', !isLegal(hand, card('ember', 9), card('wave', 5)));

// Trick winner: trump beats led suit; higher led card beats lower; side suit never wins.
check('trump beats led ace-high', trickWinner([{ side: 'you', card: card('wave', 10) }, { side: 'keeper', card: card('star', 2) }], 'star') === 'keeper');
check('higher led card wins', trickWinner([{ side: 'you', card: card('wave', 4) }, { side: 'keeper', card: card('wave', 9) }], 'star') === 'keeper');
check('side suit cannot win', trickWinner([{ side: 'keeper', card: card('ember', 3) }, { side: 'you', card: card('leaf', 10) }], 'star') === 'keeper');
check('higher trump wins', trickWinner([{ side: 'you', card: card('star', 5) }, { side: 'keeper', card: card('star', 8) }], 'star') === 'keeper');

// Scoring: base trick, Surge, last trick, Streak reset after bonus.
check('plain trick = 1', scoreTrick('you', card('wave', 9), false, { you: 0, keeper: 0 }).points === 1);
check('surge trick = 3', scoreTrick('you', card('wave', 7), false, { you: 0, keeper: 0 }).points === 3);
check('last trick = 3', scoreTrick('you', card('wave', 9), true, { you: 0, keeper: 0 }).points === 3);
const streak = scoreTrick('you', card('wave', 9), false, { you: 2, keeper: 0 });
check('third in a row = 4 with streak reset', streak.points === 4 && streak.streaks.you === 0);
check('loser streak resets', scoreTrick('keeper', card('wave', 9), false, { you: 2, keeper: 0 }).streaks.you === 0);

// Match end at 21, ties continue.
check('21 wins', matchWinner({ you: 21, keeper: 10 }) === 'you');
check('below target no winner', matchWinner({ you: 20, keeper: 20 }) === null);
check('tied over target continues', matchWinner({ you: 23, keeper: 23 }) === null);
check('higher over target wins', matchWinner({ you: 22, keeper: 25 }) === 'keeper');

// Keeper: always legal, over 500 full simulated matches (both sides Keeper-driven).
let illegal = 0, matchesDone = 0, totalTricks = 0;
for (let m = 0; m < 500; m++) {
  const rng = makeRng(1000 + m);
  const scores = { you: 0, keeper: 0 };
  let winner = null, round = 0;
  while (!winner && round < 40) {
    round++;
    const trump = SUITS[(round - 1) % SUITS.length].key;
    const d = shuffled(buildDeck(), rng);
    const hands = { you: sortHand(d.slice(0, HAND_SIZE)), keeper: sortHand(d.slice(HAND_SIZE, HAND_SIZE * 2)) };
    let leader = round % 2 === 1 ? 'you' : 'keeper';
    let streaks = { you: 0, keeper: 0 };
    for (let t = 0; t < HAND_SIZE; t++) {
      totalTricks++;
      const other = leader === 'you' ? 'keeper' : 'you';
      const leadCard = keeperPlay(hands[leader], null, trump, t, HAND_SIZE);
      if (!isLegal(hands[leader], leadCard, null)) illegal++;
      hands[leader] = hands[leader].filter((c) => c.id !== leadCard.id);
      const followCard = keeperPlay(hands[other], leadCard, trump, t, HAND_SIZE);
      if (!isLegal(hands[other], followCard, leadCard)) illegal++;
      hands[other] = hands[other].filter((c) => c.id !== followCard.id);
      const plays = [{ side: leader, card: leadCard }, { side: other, card: followCard }];
      const w = trickWinner(plays, trump);
      const scored = scoreTrick(w, plays.find((p) => p.side === w).card, t === HAND_SIZE - 1, streaks);
      streaks = scored.streaks;
      scores[w] += scored.points;
      leader = w;
    }
    winner = matchWinner(scores);
  }
  if (winner) matchesDone++;
}
check('keeper never plays illegally in 500 matches', illegal === 0);
check('all 500 simulated matches finish', matchesDone === 500);
check('simulation covered thousands of tricks', totalTricks > 5000);

console.log(`Tidebound tests: ${passed} passed, ${failed} failed (${totalTricks} simulated tricks)`);
if (failed > 0) process.exit(1);
console.log('ALL TESTS PASSED');
