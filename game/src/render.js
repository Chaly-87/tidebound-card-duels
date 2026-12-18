// render.js — DOM rendering for Tidebound: card faces, the open table,
// score pips, and the title / win / loss screens. Pure presentation: it
// reads the game state main.js owns and paints it.

import { suitOf, SURGE_RANK } from './deck.js';

export function el(id) { return document.getElementById(id); }

export function cardFace(card, opts = {}) {
  const suit = suitOf(card.suit);
  const div = document.createElement('div');
  div.className = 'card' + (opts.small ? ' small' : '') +
    (opts.playable ? ' playable' : '') + (opts.selected ? ' selected' : '') +
    (opts.dim ? ' dim' : '') + (card.rank === SURGE_RANK ? ' surge' : '');
  div.style.setProperty('--suit', suit.color);
  div.style.setProperty('--suit-soft', suit.soft);
  div.dataset.cardId = card.id;
  div.innerHTML =
    `<span class="corner tl">${card.rank}<i>${suit.glyph}</i></span>` +
    `<span class="pip">${suit.glyph}</span>` +
    `<span class="rank-big">${card.rank}</span>` +
    (card.rank === SURGE_RANK ? '<span class="surge-tag">SURGE</span>' : '') +
    `<span class="corner br">${card.rank}<i>${suit.glyph}</i></span>`;
  div.title = `${card.rank} of ${suit.name}`;
  return div;
}

export function renderHand(container, hand, opts = {}) {
  container.innerHTML = '';
  hand.forEach((card, i) => {
    const face = cardFace(card, {
      small: opts.small,
      playable: opts.playableIds?.includes(card.id),
      selected: opts.selectedId === card.id,
      dim: opts.dimIds?.includes(card.id),
    });
    face.style.setProperty('--i', i);
    face.style.setProperty('--n', hand.length);
    if (opts.onPick) face.addEventListener('click', () => opts.onPick(card));
    container.appendChild(face);
  });
}

export function renderTrick(container, plays, trumpSuit) {
  container.innerHTML = '';
  for (const play of plays) {
    const wrap = document.createElement('div');
    wrap.className = `trick-slot ${play.side}`;
    const face = cardFace(play.card, { small: true });
    face.classList.add('landed');
    const who = document.createElement('span');
    who.className = 'trick-who';
    who.textContent = play.side === 'you' ? 'YOU' : 'KEEPER';
    wrap.append(face, who);
    container.appendChild(wrap);
  }
  if (plays.length === 0) {
    const hint = document.createElement('div');
    hint.className = 'trick-hint';
    hint.textContent = `Trump: ${suitOf(trumpSuit).glyph} ${suitOf(trumpSuit).name}`;
    container.appendChild(hint);
  }
}

export function renderScores(state) {
  el('score-you').textContent = state.scores.you;
  el('score-keeper').textContent = state.scores.keeper;
  el('round-label').textContent = `Round ${state.round}`;
  el('trick-label').textContent = `Trick ${Math.min(state.trickIndex + 1, 6)} of 6`;
  const trump = suitOf(state.trumpSuit);
  const banner = el('trump-banner');
  banner.textContent = `${trump.glyph} ${trump.name} is trump`;
  banner.style.setProperty('--suit', trump.color);
  el('tricks-you').textContent = '●'.repeat(state.tricksWon.you) || '—';
  el('tricks-keeper').textContent = '●'.repeat(state.tricksWon.keeper) || '—';
}

export function setMessage(text, kind = '') {
  const m = el('message');
  m.textContent = text;
  m.className = `message ${kind}`;
}

export function showScreen(name) {
  for (const s of ['title', 'table', 'end']) {
    el(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
}

export function renderEnd(winner, state) {
  const won = winner === 'you';
  el('end-title').textContent = won ? 'You take the tide!' : 'The Keeper holds the tide';
  el('end-sub').textContent = won
    ? 'Victory — the open table is yours.'
    : 'Defeat — read the Keeper’s hand and strike back.';
  el('end-score').textContent = `You ${state.scores.you} · Keeper ${state.scores.keeper}`;
  el('screen-end').classList.toggle('won', won);
  el('screen-end').classList.toggle('lost', !won);
  const confetti = el('confetti');
  confetti.innerHTML = '';
  if (won) {
    const glyphs = ['▲', '●', '◆', '★'];
    const colors = ['#e2483d', '#2e7fd9', '#2f9e57', '#d99a16'];
    for (let i = 0; i < 40; i++) {
      const s = document.createElement('span');
      s.textContent = glyphs[i % 4];
      s.style.left = `${(i * 37) % 100}%`;
      s.style.color = colors[i % 4];
      s.style.animationDelay = `${(i % 10) * 0.12}s`;
      if (document.body.classList.contains('shot')) {
        s.style.top = `${(i * 53) % 75}%`;
        s.style.transform = `rotate(${(i * 47) % 180}deg)`;
      }
      confetti.appendChild(s);
    }
  }
}
