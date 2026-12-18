// rules.js — pure Tidebound rules, no DOM: who may play what, who takes a
// trick, and how a round scores. The tests exercise this file directly.
//
// A round: trump suit is named, both sides hold 6 cards, 6 tricks are played.
// The trick winner leads the next trick. Follow the led suit if you can;
// trump beats the led suit. Round score: 1 per trick, +2 Surge when the
// winning card is a 7, +3 Streak for 3 tricks in a row, +2 for the last
// trick. First side to 21 points at a round's end wins the match.

import { SURGE_RANK } from './deck.js';

export const HAND_SIZE = 6;
export const MATCH_TARGET = 21;
export const POINTS = { trick: 1, surge: 2, streak: 3, lastTrick: 2 };

export function legalPlays(hand, ledCard) {
  if (!ledCard) return hand.slice();
  const following = hand.filter((c) => c.suit === ledCard.suit);
  return following.length > 0 ? following : hand.slice();
}

export function isLegal(hand, card, ledCard) {
  return legalPlays(hand, ledCard).some((c) => c.id === card.id);
}

// Strength of a card inside one trick: trump outranks led suit, led suit
// outranks a side suit; rank decides inside a class.
export function trickStrength(card, ledSuit, trumpSuit) {
  const cls = card.suit === trumpSuit ? 2 : card.suit === ledSuit ? 1 : 0;
  return cls * 100 + card.rank;
}

export function trickWinner(plays, trumpSuit) {
  // plays: [{ side: 'you'|'keeper', card }] in play order; plays[0] led.
  const ledSuit = plays[0].card.suit;
  let best = plays[0];
  for (const p of plays.slice(1)) {
    if (trickStrength(p.card, ledSuit, trumpSuit) >
        trickStrength(best.card, ledSuit, trumpSuit)) best = p;
  }
  return best.side;
}

export function scoreTrick(winnerSide, winningCard, isLastTrick, streaks) {
  let points = POINTS.trick;
  const events = [];
  if (winningCard.rank === SURGE_RANK) {
    points += POINTS.surge;
    events.push('Surge +2');
  }
  if (isLastTrick) {
    points += POINTS.lastTrick;
    events.push('Last trick +2');
  }
  const next = { you: 0, keeper: 0 };
  next[winnerSide] = (streaks[winnerSide] || 0) + 1;
  if (next[winnerSide] === 3) {
    points += POINTS.streak;
    events.push('Streak +3');
    next[winnerSide] = 0;
  }
  return { points, events, streaks: next };
}

export function matchWinner(scores) {
  const you = scores.you >= MATCH_TARGET;
  const keeper = scores.keeper >= MATCH_TARGET;
  if (you && keeper) return scores.you === scores.keeper ? null : (scores.you > scores.keeper ? 'you' : 'keeper');
  if (you) return 'you';
  if (keeper) return 'keeper';
  return null;
}
