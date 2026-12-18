// deck.js — the Tidebound deck: four suits told apart by colour AND shape,
// ranks 2..10. A card is { suit, rank, id }. Seeded shuffle so a seed always
// deals the same game (used by the screenshot states and the tests).

export const SUITS = [
  { key: 'ember', name: 'Ember', glyph: '▲', color: '#e2483d', soft: '#fdeceb' },
  { key: 'wave', name: 'Wave', glyph: '●', color: '#2e7fd9', soft: '#e9f2fd' },
  { key: 'leaf', name: 'Leaf', glyph: '◆', color: '#2f9e57', soft: '#eaf7ee' },
  { key: 'star', name: 'Star', glyph: '★', color: '#d99a16', soft: '#fdf6e0' },
];

export const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
export const SURGE_RANK = 7; // winning a trick with a 7 scores a Surge bonus

export function suitOf(key) {
  return SUITS.find((s) => s.key === key);
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit: suit.key, rank, id: `${suit.key}-${rank}` });
    }
  }
  return deck;
}

// Small deterministic PRNG (mulberry32) so seeds reproduce deals exactly.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(deck, rng) {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function sortHand(hand) {
  const order = new Map(SUITS.map((s, i) => [s.key, i]));
  return hand.slice().sort((a, b) =>
    order.get(a.suit) - order.get(b.suit) || a.rank - b.rank);
}

export function cardLabel(card) {
  return `${card.rank} of ${suitOf(card.suit).name}`;
}
