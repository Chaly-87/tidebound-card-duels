// ai.js — the Keeper, Tidebound's opponent. Both hands are face up on the
// open table, so the Keeper plays readable tactics you can counter: it wins
// cheaply when a trick is worth taking, trumps only a rich trick, guards
// its Surge 7s, and leads low from its longest suit to draw your trump.

import { SURGE_RANK } from './deck.js';
import { legalPlays, trickStrength } from './rules.js';

function lowest(cards) {
  return cards.slice().sort((a, b) => a.rank - b.rank)[0];
}

function bySuit(hand) {
  const map = new Map();
  for (const c of hand) {
    if (!map.has(c.suit)) map.set(c.suit, []);
    map.get(c.suit).push(c);
  }
  return map;
}

// Keeper leads: lowest card of its longest non-trump suit (a probe). With
// only trump left it leads its Surge 7 if it holds one, else its lowest.
export function keeperLead(hand, trumpSuit) {
  const suits = bySuit(hand);
  let bestSuit = null;
  for (const [suit, cards] of suits) {
    if (suit === trumpSuit) continue;
    if (!bestSuit || cards.length > suits.get(bestSuit).length) bestSuit = suit;
  }
  if (bestSuit) return lowest(suits.get(bestSuit));
  const surge = hand.find((c) => c.rank === SURGE_RANK);
  return surge || lowest(hand);
}

// Keeper follows your lead. trickIndex is 0-based; the last trick and a
// led 7 are worth fighting for, cheap tricks are ducked.
export function keeperFollow(hand, ledCard, trumpSuit, trickIndex, handSize) {
  const legal = legalPlays(hand, ledCard);
  const ledStrength = trickStrength(ledCard, ledCard.suit, trumpSuit);
  const winners = legal.filter(
    (c) => trickStrength(c, ledCard.suit, trumpSuit) > ledStrength);
  const richTrick = ledCard.rank >= 8 || ledCard.rank === SURGE_RANK ||
    trickIndex >= handSize - 2;

  if (winners.length > 0) {
    const cheapest = lowest(winners);
    const spendsTrump = cheapest.suit === trumpSuit && ledCard.suit !== trumpSuit;
    if (richTrick || !spendsTrump) return cheapest;
    // Duck a cheap trick rather than burn trump: shed the lowest legal card.
    return lowest(legal);
  }
  // Cannot win: shed the lowest card that is not a guarded Surge 7.
  const sheddable = legal.filter((c) => c.rank !== SURGE_RANK);
  return lowest(sheddable.length > 0 ? sheddable : legal);
}

export function keeperPlay(hand, ledCard, trumpSuit, trickIndex, handSize) {
  return ledCard
    ? keeperFollow(hand, ledCard, trumpSuit, trickIndex, handSize)
    : keeperLead(hand, trumpSuit);
}
