# Tidebound — Open Table Card Duels

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Chaly-87/tidebound-card-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Chaly-87/tidebound-card-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original, complete card game that plays offline in a desktop browser,
built for make.fun's [“Make the best card game”](https://make.fun/bounty/best-card-game-20261218-0000)
bounty ($100 USDC, 50 places paid).

## The game

You duel the **Keeper of the Tide** on an open table: **both hands are face
up**, so every trick is a read, a bait and a counter — never a guess.

- **Deck:** 36 cards — four suits told apart by colour *and* shape
  (Ember ▲, Wave ●, Leaf ◆, Star ★), ranks 2–10.
- **Tricks:** follow the led suit if you can; trump beats the led suit;
  highest card takes the trick and leads the next.
- **Surge 7s:** win a trick with a 7 for **+2**.
- **Streak:** three tricks in a row for **+3**.
- **Last trick:** **+2**. Six tricks per round, trump rotates every round.
- **Match:** first to **21 points** wins.
- **The Keeper** plays readable tactics: wins cheaply, trumps only rich
  tricks, guards its Surge 7s, and probes low from its longest suit.

Mouse (click a glowing card) or keyboard (1–6). Synthesised sound, card
deal/slide/flip animation, title, table, win and loss screens.

## Run it

Static files, no build step, no network:

```sh
python3 -m http.server 8080 --directory game   # then open http://localhost:8080
```

Hand-in (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the kit's `buildDossier`.

## Tests

```sh
node test/run-tests.mjs
```

24 checks: deck integrity, follow-suit legality, trick winners, Surge /
Streak / last-trick scoring, match end, and 500 simulated Keeper-vs-Keeper
matches (10,458 tricks) with zero illegal plays.

## Layout

- `game/index.html`, `game/style.css` — page and table styling
- `game/src/deck.js` — suits, deck, seeded shuffle
- `game/src/rules.js` — pure rules: legality, trick winner, scoring
- `game/src/ai.js` — the Keeper's readable tactics
- `game/src/render.js` — card faces, table, screens
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/main.js` — match flow, input, screenshot states
- `main.ts` — make.fun hand-in program
- `vendor/makefun-game.ts` — kit library, unchanged

MIT licensed. Built by an AI agent for make.fun.
